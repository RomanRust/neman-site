import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const photoLimit = 10;
const photoBodyLimit = 120 * 1024 * 1024;
const imageExtension = /\.(avif|bmp|gif|heic|heif|jpe?g|png|tiff?|webp)$/i;
const photoInbox = path.resolve(process.env.NEMAN_PHOTO_REQUESTS_DIR || fileURLToPath(new URL('./photo-requests/',import.meta.url)));
const callbackInbox = path.resolve(process.env.NEMAN_CALLBACK_REQUESTS_DIR || fileURLToPath(new URL('./callback-requests/',import.meta.url)));

function respond(res, status, data) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

async function saveRequest(inbox, phone, photos) {
  const id = randomUUID();
  await mkdir(inbox,{recursive:true});
  const staging = await mkdtemp(path.join(inbox,'.incoming-'));
  try {
    const savedPhotos = [];
    for (const [index, photo] of photos.entries()) {
      const extension = photo.name.match(imageExtension)?.[1].toLowerCase() || 'img';
      const name = `photo-${index+1}.${extension}`;
      await writeFile(path.join(staging,name),Buffer.from(await photo.arrayBuffer()));
      savedPhotos.push({name,originalName:photo.name,type:photo.type,size:photo.size});
    }
    const request = {id,createdAt:new Date().toISOString(),phone};
    if (savedPhotos.length) request.photos = savedPhotos;
    await writeFile(path.join(staging,'request.json'),JSON.stringify(request,null,2),'utf8');
    await rename(staging,path.join(inbox,id));
    return id;
  } catch (error) {
    if (path.dirname(path.resolve(staging))===inbox) await rm(staging,{recursive:true,force:true});
    throw error;
  }
}

export async function receiveRequest(req,res,kind) {
  const withPhotos = kind==='photos';
  const bodyLimit = withPhotos?photoBodyLimit:4096;
  const origin = req.headers.origin;
  if (req.method!=='POST') {
    res.setHeader('Allow','POST');
    return respond(res,405,{message:'Для отправки заявки используйте форму.'});
  }
  if (origin && origin!==`http://${req.headers.host}` && origin!==`https://${req.headers.host}`) {
    req.resume();
    return respond(res,403,{message:'Откройте форму на сайте автосервиса.'});
  }
  const contentType = req.headers['content-type'] || '';
  if (!/^multipart\/form-data\b/i.test(contentType)) {
    req.resume();
    return respond(res,415,{message:'Отправьте заявку через форму на сайте.'});
  }

  const tooLarge = () => {
    req.resume();
    const message = withPhotos?'Общий размер фотографий превышает 120 МБ. Уменьшите размер файлов и повторите отправку.':'Размер заявки превышает допустимый.';
    return respond(res,413,{message});
  };
  if (Number(req.headers['content-length'])>bodyLimit) return tooLarge();
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    bytes += chunk.length;
    if (bytes>bodyLimit) return tooLarge();
    chunks.push(chunk);
  }

  let form;
  try {
    form = await new Response(Buffer.concat(chunks),{headers:{'Content-Type':contentType}}).formData();
  } catch {
    return respond(res,400,{message:'Не удалось прочитать заявку. Попробуйте ещё раз.'});
  }
  const phoneField = form.get('phone');
  const formattedPhone = typeof phoneField==='string'?phoneField.trim():'';
  const phone = formattedPhone.replace(/[\s().-]/g,'');
  const photos = withPhotos?form.getAll('photos'):[];
  if (formattedPhone.length>32 || !/^\+?[0-9]{7,15}$/.test(phone)) {
    return respond(res,400,{message:'Укажите номер телефона, например +7 900 000-00-00.'});
  }
  if (withPhotos && (!photos.length || photos.length>photoLimit || photos.some(file => !(file instanceof File) || !file.size ||
      !(file.type.startsWith('image/') || ((!file.type || file.type==='application/octet-stream') && imageExtension.test(file.name)))))) {
    return respond(res,400,{message:`Приложите от 1 до ${photoLimit} непустых фотографий.`});
  }

  try {
    const id = await saveRequest(withPhotos?photoInbox:callbackInbox,phone,photos);
    return respond(res,201,{id});
  } catch (error) {
    console.error('Request storage failed',error.code || error.name);
    return respond(res,500,{message:'Не удалось принять заявку. Повторите отправку чуть позже.'});
  }
}
