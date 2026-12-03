import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chineseService, contact, promotions, services, supportedAirSuspension } from './content.mjs';
import { photoLimit } from './request-inbox.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, 'src');
const buildPortable = process.argv.includes('--portable');
const dist = path.join(root, buildPortable?'docs':'dist');
const tilda = path.join(root, 'tilda');
const buildTilda = process.argv.includes('--tilda');
const priceData = JSON.parse(await readFile(path.join(root, 'prices.json'), 'utf8'));
const priceByRoute = new Map(priceData.services.map(service => [service.route, service]));
const serviceByRoute = new Map(services.map(service => [service.route, service]));
const brand = 'Автосервис «НЕМАН»';
const siteOrigin = new URL(process.env.NEMAN_SITE_URL || 'https://neman96.ru').origin;
const catalogRoute = '/uslugi-i-ceny';
const contactRoute = '/kontaktyi-i-shema-proezda';
const promoRoute = '/akcii';
const reviewRoute = '/otzyvy';
const nav = [[catalogRoute, 'Услуги и цены'], [chineseService.route, chineseService.label], [promoRoute, 'Акции'], [reviewRoute, 'Отзывы'], [contactRoute, 'Контакты']];
const categoryName = {body:'Кузовной ремонт и покраска', mechanic:'Механический ремонт'};
const legalNote = 'Стоимость в прайсе ориентировочная. Смету согласуем до начала работ.';
const iconNames = new Set([...services.map(s=>s.icon), 'phone','map-pin','photo-scan','spray','tool','tag','message-circle','brand-telegram','brand-whatsapp','brand-vk','arrows-horizontal','x','menu-2','chevron-down','plus','shield-check','circle-check','clock','mail','receipt','route','file-description']);
const icons = new Map(await Promise.all([...iconNames].map(async name => [name,
  (await readFile(path.join(src,'icons',name+'.svg'),'utf8')).replace('<svg','<svg aria-hidden="true" focusable="false"')])));
const serviceThumb = service => 'service-thumbs/'+service.slug+'.webp';
const assetNames = new Set(['logo.svg','logo-white.svg','body-front.webp','body-rear.webp','hero-after.webp','hero-before.webp','geely-chery.webp',
  'home-reviews.webp','home-promotions.webp',
  ...services.map(service=>service.asset+'.webp'), ...services.map(serviceThumb)]);
const inlineAssets = new Map(buildTilda?await Promise.all([...assetNames].map(async name => [
  name, 'data:image/'+(name.endsWith('.svg')?'svg+xml':'webp')+';base64,'+(await readFile(path.join(src,'assets',name))).toString('base64'),
])):[]);
const css = await readFile(path.join(src,'styles.css'),'utf8');
const js = await readFile(path.join(src,'site.js'),'utf8');
const scriptVersion = createHash('sha256').update(js).digest('hex').slice(0,12);

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icon = name => icons.get(name);
const tildaAlias = route => route === '/' ? '/' : ('/'+route.split('/').at(-1)).replace('_','-');
const fileAt = route=>route==='/'?'index.html':route==='/404'?'404.html':route.slice(1)+'/index.html';
const relativeFile = (fromRoute,file)=>path.posix.relative(path.posix.dirname(fileAt(fromRoute)),file);
const dateLabel = value => value.split('-').reverse().join('.');
const number = new Intl.NumberFormat('ru-RU');
const formatPrice = value => {
  if (!value) return '—';
  const clean = value.trim().replace(/^от /i,'от ').replace(/\b\d{4,6}\b/g,digit=>number.format(Number(digit)));
  if (/руб/i.test(clean)) return clean.replace(/руб(?:лей|ля)?\.?/i,'₽');
  if (/^(?:от\s+)?\d/i.test(clean) && !/[₽%]/.test(clean)) return clean.replace(/(\*+)$/, ' ₽$1')+(clean.endsWith('*')?'':' ₽');
  return clean;
};
const link = (href,label,className='',symbol='') => `<a${className?' class="'+className+'"':''} href="${esc(href)}">${symbol?icon(symbol):''}${esc(label)}</a>`;
const action = (id,label,className='nm-button nm-primary',symbol='')=>`<button class="${className}" type="button" data-open="${esc(id)}">${symbol?icon(symbol):''}${esc(label)}</button>`;
const callback = () => action('nm-callback','Заказать звонок','nm-button nm-primary','phone');
const photoPicker = (label,style,marker) => `<label class="nm-button ${style} nm-photo-picker">${esc(label)}
  <input type="file" accept="image/*" class="ym-disable-keys" ${marker}></label>`;
const photoEstimate = () => photoPicker('Оценить по фото','nm-hero-outline','id="photo-estimate" data-estimate-photo');
const outline = 'nm-button nm-outline';
const phoneField = (attribute='') => `<label>Номер телефона<input type="tel" name="phone" maxlength="32" autocomplete="tel" class="ym-disable-keys"${attribute?' '+attribute:''} required></label>`;
const frame = (title,srcUrl) => `<iframe title="${esc(title)}" src="${esc(srcUrl)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
const heading = (title,description='') => `<div class="nm-section-head"><h2>${esc(title)}</h2>${description?`<p>${esc(description)}</p>`:''}</div>`;
const sect = (content,extra='') => `<section class="nm-section ${extra}"><div class="nm-container">${content}</div></section>`;
const channels = () => `<div class="nm-channels">${link(contact.telegram,'Telegram',outline,'brand-telegram')}${link(contact.whatsapp,'WhatsApp',outline,'brand-whatsapp')}${link(contact.max,'MAX',outline,'message-circle')}</div>`;
const lookUpPrice = service => priceByRoute.get(service.route);
const detailId = service => 'nm-price-'+service.slug;

function priceGroups(service, asQuickView = false) {
  const source = lookUpPrice(service);
  return `<div class="nm-price-groups" data-price-rows="${source.groups.reduce((n,g)=>n+g.rows.length,0)}">${source.groups.map((group,i)=>{
    const table = `<table class="nm-table"><thead><tr><th scope="col">Работа</th>${group.columns.map(col=>`<th scope="col">${esc(col)}</th>`).join('')}</tr></thead><tbody>${group.rows.map(row=>`<tr><th scope="row">${esc(row.name)}</th>${row.values.map((val,i)=>`<td data-col="${esc(group.columns[i]||'Цена')}">${esc(formatPrice(val))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const title = esc(group.title);
    if (source.groups.length===1) return `<section class="nm-price-block"><h3>${title}</h3>${table}</section>`;
    return `<details class="nm-price-block"${i<1||(!asQuickView&&source.groups.length<=5)?' open':''}><summary>${title}${icon('chevron-down')}</summary>${table}</details>`;
  }).join('')}</div>${source.notes.length?`<div class="nm-price-notes">${source.notes.map(note=>`<p>${esc(note)}</p>`).join('')}</div>`:''}`;
}

function renderer(mode, fromRoute = '/') {
  const isTilda = mode==='tilda';
  const isPortable = mode==='portable';
  const estimateEndpoint = isPortable||isTilda?'':'/api/photo-estimates';
  const callbackEndpoint = isPortable||isTilda?'':'/api/callback-requests';
  const url = raw => {
    if ((!isPortable&&!isTilda)||!raw.startsWith('/')) return raw;
    const hashIndex = raw.indexOf('#');
    const route = hashIndex<0?raw:raw.slice(0,hashIndex);
    const hash = hashIndex<0?'':raw.slice(hashIndex);
    return (isTilda?tildaAlias(route):relativeFile(fromRoute,fileAt(route)))+hash;
  };
  const staticFile = file => isPortable?relativeFile(fromRoute,file):'/'+file;
  const asset = name => isTilda?inlineAssets.get(name):staticFile('assets/'+name);
  const img = (name,alt,className='',extra='')=>`<img ${className?'class="'+className+'" ':''}src="${asset(name)}" alt="${esc(alt)}" ${extra}>`;
  const menu = active => nav.map(([route,label])=>`<a href="${url(route)}"${route===chineseService.route?' class="nm-nav-featured"':''}${active===route?' aria-current="page"':''}>${esc(label)}</a>`).join('');
  const header = active=>`<header class="nm-header"><div class="nm-container nm-header-inner">
    <a class="nm-brand" href="${url('/')}">${img('logo.svg','НЕМАН')}<span>Автосервис полного цикла</span></a>
    <nav class="nm-nav" aria-label="Основное меню">${menu(active)}</nav>${link(contact.tel,contact.phone,'nm-phone','phone')}
    <details class="nm-mobile-nav"><summary aria-label="Меню">${icon('menu-2')}</summary><nav aria-label="Мобильное меню">${menu(active)}</nav></details>
  </div></header>`;
  const footer = ()=>`<footer class="nm-footer"><div class="nm-container">
    <div class="nm-footer-main"><div><h2>Как нас найти</h2><p>${esc(contact.address)}</p>${link(url(contactRoute)+'#map','Схема проезда','nm-inline','map-pin')}</div>
    <div class="nm-footer-action">${link(contact.tel,contact.phone,'nm-phone')}${callback()}</div></div>
    <div class="nm-footer-links"><a href="${url('/')}">${img('logo-white.svg','НЕМАН')}</a>${link(contact.vk,'ВКонтакте','nm-inline','brand-vk')}</div>
  </div></footer>`;
  const callbackDialog = ()=>`<dialog class="nm-dialog" id="nm-callback" aria-labelledby="nm-callback-title">
    <div class="nm-dialog-frame"><header class="nm-dialog-head"><h2 id="nm-callback-title">Обратный звонок</h2><button type="button" class="nm-icon-button" data-close aria-label="Закрыть">${icon('x')}</button></header>
    <div class="nm-dialog-body">
      <p>${callbackEndpoint?'Оставьте номер, чтобы автосервис мог вам перезвонить.':'Укажите номер и отправьте готовое сообщение в WhatsApp автосервиса.'}</p>
      <form class="nm-request-form ym-disable-submit" method="post" data-callback-form${callbackEndpoint?` action="${callbackEndpoint}" enctype="multipart/form-data"`:` data-callback-whatsapp="${esc(contact.whatsapp)}"`}>
        ${phoneField()}
        <button type="submit" class="nm-button nm-primary" disabled>${callbackEndpoint?'Оставить номер':'Продолжить в WhatsApp'}</button>
        <p data-callback-form-status role="status" hidden></p>
      </form>
      <div class="nm-actions">${link(contact.tel,contact.phone,outline,'phone')}${link(contact.telegram,'Telegram',outline,'brand-telegram')}
        ${callbackEndpoint?`<a class="${outline}" data-envybox hidden href="https://neman96.ru/">Перезвоните мне сейчас</a>`:''}
      </div>
      ${callbackEndpoint?`<p class="nm-callback-notice" data-callback-status hidden role="status"></p><p class="nm-fine">${link(contact.agreement,'Условия обработки данных')}</p>`:''}
    </div></div></dialog>`;
  const breadcrumbs = name => `<nav class="nm-crumbs" aria-label="Путь к странице">${link(url('/'),'Главная')}<span aria-hidden="true">/</span><span>${esc(name)}</span></nav>`;
  const photoStrip = (hasPicker=true)=>{
    const channel = hasPicker?'через сайт':link(url('/#photo-estimate'),'через сайт','nm-estimate-link');
    const description = estimateEndpoint?`Отправьте фото ${channel} или в удобном мессенджере.`:'Отправьте фотографии в удобном мессенджере.';
    return `<section class="nm-photo-strip" id="estimate" aria-labelledby="nm-estimate-title"><div class="nm-container nm-photo-inner">
      <span class="nm-photo-icon">${icon('photo-scan')}</span><div class="nm-strip-copy"><h2 id="nm-estimate-title">Оценка ремонта по фото</h2>
      <p>${description}</p></div>${channels()}
    </div></section>${hasPicker?photoEstimateDialog():''}`;
  };
  const photoEstimateDialog = ()=>`<dialog class="nm-dialog" id="nm-photo-estimate" aria-labelledby="nm-photo-estimate-title" data-photo-limit="${photoLimit}">
    <div class="nm-dialog-frame"><header class="nm-dialog-head"><h2 id="nm-photo-estimate-title">Оценка ремонта по фото</h2>
      <button type="button" class="nm-icon-button" data-close aria-label="Закрыть">${icon('x')}</button></header>
      <div class="nm-dialog-body">
        <p class="nm-photo-count" data-photo-count aria-live="polite"></p>
        <p data-photo-status role="status" hidden></p>
        <ul class="nm-photo-list ym-hide-content" data-photo-list aria-label="Выбранные фотографии" hidden></ul>
        <template data-photo-item><li class="nm-photo-thumb">
          <img alt="" decoding="async"><span hidden>Предпросмотр недоступен</span>
          <button type="button" class="nm-photo-remove" data-remove-photo>${icon('x')}</button>
        </li></template>
        <div class="nm-actions nm-photo-transfer">
          <button type="button" class="nm-button nm-primary" data-share-photo hidden>Поделиться фото</button>
          ${photoPicker('Добавить ещё фото','nm-outline','data-more-photos')}
        </div>
        ${estimateEndpoint?`<form class="nm-request-form ym-disable-submit" action="${estimateEndpoint}" method="post" enctype="multipart/form-data" data-photo-request>
          ${phoneField('data-photo-phone')}
          <button type="submit" class="nm-button nm-primary" disabled>Отправить с сайта</button>
          <p data-photo-request-status role="status" hidden></p>
        </form>`:`<div class="nm-request-form">${phoneField('data-photo-phone')}
          <button type="button" class="nm-button nm-outline" data-copy-estimate-message hidden>Скопировать сообщение</button>
        </div>`}
        <p>Фото также можно отправить в мессенджере.</p>${channels()}
      </div>
    </div></dialog>`;
  const pageTitle = (title,{description='',symbol,featured=Boolean(symbol)}={})=>`<section class="nm-page-title${featured?' nm-page-title-featured':''}"><div class="nm-container">
    ${breadcrumbs(title)}<div class="nm-page-title-row"><div><h1>${esc(title)}</h1>${description?`<p>${esc(description)}</p>`:''}</div>
    ${symbol?`<span class="nm-page-title-symbol">${icon(symbol)}</span>`:''}</div>
  </div></section>`;
  const serviceList = cat=>`<section class="nm-service-list nm-${cat}"><h3>${categoryName[cat]}</h3>
    <ul>${services.filter(service=>service.category===cat).map(service=>`<li><a class="nm-service-link" href="${esc(url(service.route))}">
      ${img(serviceThumb(service),'','nm-service-photo','width="502" height="331" loading="lazy" decoding="async"')}
      <span class="nm-service-name">${esc(service.name)}</span></a></li>`).join('')}</ul></section>`;
  const chineseBanner = (headingTag='h2')=>`<section class="nm-chinese-banner" aria-labelledby="nm-chinese-banner-title">
    <div class="nm-chinese-banner-copy">
      <${headingTag} id="nm-chinese-banner-title">${esc(chineseService.name)}</${headingTag}>
      <p>Диагностика, плановое обслуживание, ремонт двигателя, подвески и кузова.</p>
      ${link(url(chineseService.route),'Смотреть услуги','nm-button nm-primary')}
    </div>
    <div class="nm-chinese-banner-photo">${img('geely-chery.webp','','','width="1120" height="747" loading="lazy" decoding="async"')}</div>
  </section>`;
  const homeCard = (route,title,actionLabel,photo)=>`<section class="nm-home-card">
    ${img(photo,'','nm-home-card-photo','width="1120" height="560" loading="lazy" decoding="async"')}
    <div><h3>${esc(title)}</h3>${link(url(route),actionLabel,'nm-home-card-link')}</div>
  </section>`;
  const home = ()=>`<section class="nm-home-hero" aria-labelledby="nm-home-title">
    <div class="nm-container nm-hero-inner"><div class="nm-hero-copy">
      ${link(url(contactRoute),contact.address,'nm-hero-location','map-pin')}
      <h1 id="nm-home-title">Автосервис<br>полного цикла</h1>
      <p>СТО в Екатеринбурге. Кузовной и механический<br> ремонт, диагностика и плановое ТО.</p>
      <div class="nm-actions">${callback()}${photoEstimate()}</div>
    </div></div>
    <div id="nm-comparison" class="nm-comparison" data-before="${asset('hero-before.webp')}">
      ${img('hero-after.webp','Чистая серебристая BMW после ремонта','nm-car-after','width="1536" height="1024" fetchpriority="high" draggable="false"')}
      <div class="nm-car-before" aria-hidden="true"></div><div class="nm-shade" aria-hidden="true"></div>
      <span class="nm-compare-only nm-compare-label nm-before-label" aria-hidden="true">До ремонта</span>
      <span class="nm-compare-only nm-compare-label nm-after-label" aria-hidden="true">После ремонта</span>
      <input class="nm-compare-only nm-range" type="range" min="0" max="100" step="1" value="49" aria-label="Сравнить BMW до и после ремонта">
      <span class="nm-compare-only nm-compare-divider" aria-hidden="true"></span>
      <span class="nm-compare-only nm-compare-grip" aria-hidden="true">${icon('arrows-horizontal')}</span>
    </div></section>${photoStrip()}
    ${sect(`<div class="nm-section-row" id="home-services">${heading('Услуги автосервиса')}${link(url(catalogRoute),'Смотреть цены',outline,'receipt')}</div>${chineseBanner('h3')}<div class="nm-home-services">${serviceList('body')}${serviceList('mechanic')}</div>
    <div class="nm-home-links" id="home-links">${homeCard(reviewRoute,'Отзывы клиентов','Смотреть отзывы','home-reviews.webp')}
    ${homeCard(promoRoute,'Акции и скидки','Смотреть все акции','home-promotions.webp')}</div>`,'nm-paper')}`;

  const relatedMechanicalServices = (service,className)=>`<ul class="${className}">${services
    .filter(item=>item.category==='mechanic'&&item.route!==service.route)
    .map(item=>`<li>${link(url(item.route),item.name)}</li>`).join('')}</ul>`;
  const card = service => `<article class="nm-catalog-card nm-catalog-service-card"><h3>${esc(service.name)}</h3>
    <div class="nm-catalog-card-controls">${action(detailId(service),'Смотреть цены','nm-button nm-catalog-price')}
    ${service.category==='mechanic'?`<details class="nm-catalog-card-more" name="nm-other-mechanical-services">
      <summary>Другие услуги</summary>${relatedMechanicalServices(service,'nm-catalog-other-list')}</details>`:''}</div></article>`;
  const priceDialog = service => `<dialog class="nm-dialog nm-dialog-wide" id="${detailId(service)}" aria-labelledby="${detailId(service)}-title">
    <div class="nm-dialog-frame"><header class="nm-dialog-head"><h2 id="${detailId(service)}-title">${esc(service.name)}</h2><button type="button" data-close class="nm-icon-button" aria-label="Закрыть прайс">${icon('x')}</button></header>
    <div class="nm-dialog-body"><p class="nm-fine">${legalNote}</p>${priceGroups(service,true)}</div>
    <div class="nm-dialog-actions">${link(url(service.route),'Страница услуги',outline)}${link(contact.tel,'Уточнить стоимость','nm-button nm-primary','phone')}</div></div>
    </dialog>`;
  const catalog = ()=>pageTitle('Услуги и цены',{description:'Прайс СТО «НЕМАН» в Екатеринбурге.',featured:true})+
    sect(`${chineseBanner()}<nav class="nm-category-nav" aria-label="Категории услуг">${link('#body-services',categoryName.body,outline)}${link('#mechanic-services',categoryName.mechanic,outline)}</nav>
      ${['body','mechanic'].map(cat=>`<section class="nm-catalog-category nm-${cat}" id="${cat}-services">${heading(categoryName[cat])}<div class="nm-catalog-grid">${services.filter(s=>s.category===cat).map(card).join('')}</div></section>`).join('')}`,'nm-paper')+
    photoStrip(false)+services.map(priceDialog).join('');

  const chinesePage = ()=>`<section class="nm-sub-hero nm-chinese-hero"><div class="nm-container">
    ${breadcrumbs(chineseService.name)}
    <div class="nm-sub-inner">
      <div class="nm-sub-copy"><h1>Ремонт и ТО Geely и Chery в Екатеринбурге</h1>
      <p>В автосервисе «НЕМАН» обслуживаем китайские автомобили Geely и Chery: от планового ТО и диагностики до ремонта двигателя, подвески и кузова.</p>
      <div class="nm-actions">${link(contact.tel,'Позвонить в СТО','nm-button nm-primary','phone')}${link('#geely-chery-services','Смотреть услуги','nm-button nm-hero-outline')}</div></div>
      <div class="nm-chinese-photo">${img('geely-chery.webp','Иллюстрация к разделу о ремонте Geely и Chery','', 'width="1120" height="747" fetchpriority="high"')}</div>
    </div></div></section>
    <section class="nm-section nm-paper" id="geely-chery-services"><div class="nm-container">
    ${heading('Услуги для Geely и Chery','Выберите нужные работы. Перечень и стоимость обслуживания уточним по модели и модификации автомобиля.')}
      <div class="nm-catalog-grid nm-chinese-services">${chineseService.groups.map(group=>`<article class="nm-catalog-card">
        <span class="nm-icon-badge">${icon(group.icon)}</span><h3>${esc(group.name)}</h3><p>${esc(group.text)}</p>
        <div class="nm-card-actions">${group.routes.map(route=>{
          const service=serviceByRoute.get(route);
          return link(url(route)+'#prices',service.name,'nm-inline');
        }).join('')}</div></article>`).join('')}</div>
    </div></section>
    ${sect(`<div class="nm-section-row nm-chinese-contact">${heading('Как уточнить стоимость и записаться','Назовите марку, модель, год выпуска и пробег. Если есть неисправность, опишите, когда она проявляется, или отправьте фото повреждения.')}${link(url(catalogRoute),'Общий прайс автосервиса',outline,'receipt')}</div>`)}
    ${photoStrip(false)}`;

  const bodyMap = () => {
    const zones = priceData.zones;
    return sect(`${heading('Другие кузовные работы','Выберите деталь на схеме или откройте её из списка.')}
      <div class="nm-diagram-grid">${['front','rear'].map(side=>`<figure class="nm-diagram">
      ${img('body-'+side+'.webp',side==='front'?'Кузов спереди':'Кузов сзади')}
      ${zones.filter(zone=>zone.side===side).map(zone=>`<a class="nm-hotspot" href="${url(zone.route)}" style="--x:${zone.x}%;--y:${zone.y}%" aria-label="${esc(zone.title)}">${icon('plus')}<span>${esc(zone.title)}</span></a>`).join('')}</figure>`).join('')}</div>
      <ul class="nm-related-list">${services.filter(item=>item.category==='body'&&item.route!=='/kuzovnoj_remont').map(item=>`<li>${link(url(item.route),item.name)}</li>`).join('')}</ul>`,'nm-paper');
  };
  const trust = ()=>`<div class="nm-trust"><div class="nm-trust-main">${icon('receipt')}<div><h2>Согласуем цену до ремонта</h2><p>Оценим повреждения по фото в мессенджере и согласуем смету перед началом работ. Согласованная стоимость сохраняется на протяжении ремонта.</p></div></div><ul><li>${icon('shield-check')}Пожизненная гарантия на работы</li><li>${icon('circle-check')}Объясним, какие работы нужны</li></ul></div>`;
  const servicePage = service => `<section class="nm-sub-hero"><div class="nm-container">
    <nav class="nm-crumbs" aria-label="Путь к услуге">${link(url('/'),'Главная')}<span aria-hidden="true">/</span>${link(url(catalogRoute),'Услуги и цены')}<span aria-hidden="true">/</span><span>${esc(service.name)}</span></nav>
    <div class="nm-sub-inner"><div class="nm-sub-copy"><h1>${esc(service.name)}</h1>
    <p>${esc(service.description)}</p>
    <div class="nm-actions">${link('#prices','Смотреть цены','nm-button nm-primary','receipt')}${photoEstimate()}</div></div>
    <div class="nm-sub-image">${img(service.asset+'.webp','', '', 'fetchpriority="high"')}</div></div>
  </div></section>
  ${sect(trust(),'nm-trust-section')}
  <section class="nm-section nm-paper" id="prices"><div class="nm-container" id="tm-top-c">${heading('Цены на работы',legalNote)}${priceGroups(service)}</div></section>
  ${service.slug==='remont-pnevmopodveski'?sect(`${heading('Марки и модели')}<dl class="nm-models">${supportedAirSuspension.map(([name,models])=>`<div><dt>${esc(name)}</dt><dd>${esc(models)}</dd></div>`).join('')}</dl>`,'nm-paper'):''}
  ${service.slug.endsWith('-dsg')?sect(`${heading('Консультация по DSG')}<div class="nm-actions">${link(contact.dsg,'Telegram по ремонту DSG',outline,'brand-telegram')}${callback()}</div>`,'nm-paper'):''}
  ${service.category==='body'?bodyMap():sect(`${heading('Другие услуги')}${relatedMechanicalServices(service,'nm-related-list')}`,'nm-paper')}
  ${photoStrip()}`;

  const promo = ()=>pageTitle('Акции и скидки',{symbol:'tag'})+sect(`${heading('Архив акций','Сроки опубликованных предложений завершились. За актуальными условиями можно обратиться в автосервис.')}
    <div class="nm-promo-grid">${promotions.map(p=>`<article class="nm-promo" id="${p.id}"><span class="nm-icon-badge">${icon(p.icon)}</span>
    <p class="nm-fine">Завершилась ${dateLabel(p.date)}</p><h3>${esc(p.name)}</h3><p>${esc(p.condition)}</p>
    <details><summary>Условия акции${icon('chevron-down')}</summary><p>${esc(p.details)}</p></details></article>`).join('')}</div>
    <div class="nm-actions nm-section-action">${link(contact.tel,'Уточнить действующие акции','nm-button nm-primary','phone')}</div>`,'nm-paper');
  const address = ()=>pageTitle('Контакты и схема проезда',{symbol:'route'})+sect(`<div class="nm-contacts-grid">
    <section class="nm-contact-card"><h2>СТО «НЕМАН»</h2><dl class="nm-contact-list">
    <div><dt>${icon('map-pin')}Адрес</dt><dd>${esc(contact.address)}</dd></div>
    <div><dt>${icon('clock')}Режим работы</dt><dd>${esc(contact.schedule)}. Воскресенье — выходной.</dd></div>
    <div><dt>${icon('phone')}Телефоны</dt><dd>${link(contact.tel,contact.phone)}<br>${link(contact.secondaryTel,contact.secondaryPhone)}</dd></div>
    <div><dt>${icon('mail')}Коммерческие предложения</dt><dd>${link('mailto:'+contact.email,contact.email)}</dd></div>
    </dl><div class="nm-actions">${callback()}${link(contact.vk,'ВКонтакте',outline,'brand-vk')}</div>
    </section>
    <section class="nm-contact-card nm-map" id="map"><h2>Схема проезда</h2><p>${esc(contact.address)}</p>
    <div class="nm-embed" id="nm-map-content"></div>
    <div class="nm-actions"><button class="nm-button nm-outline" data-embed="nm-map-content" data-src="${esc(contact.mapWidget)}" data-title="Карта проезда к автосервису НЕМАН" type="button">${icon('map-pin')}Показать карту</button>${link(contact.map,'Открыть в Яндекс Картах',outline)}</div></section>
    </div>`,'nm-paper')+photoStrip(false);
  const reviews = ()=>pageTitle('Отзывы клиентов',{description:'Читайте отзывы о работе автосервиса на Флампе.',symbol:'message-circle'})+sect(`
    <div class="nm-actions">${link(contact.flamp,'Все отзывы на Флампе','nm-button nm-primary','message-circle')}${link(contact.flampReview,'Оставить отзыв',outline)}</div>
    <div class="nm-review-frame">${frame('Отзывы об автосервисе НЕМАН на Флампе',contact.flampWidget)}</div>`,'nm-paper');
  const notFound = ()=>pageTitle('Страница не найдена')+sect(`<div class="nm-actions">${link(url('/'),'На главную','nm-button nm-primary')}${link(url(catalogRoute),'Услуги и цены',outline)}</div>`);

  const pages = [
    {route:'/',name:'Главная',title:'Автосервис «НЕМАН» в Екатеринбурге — СТО и ТО автомобилей',description:'СТО «НЕМАН» в Екатеринбурге. Кузовной и механический ремонт, диагностика, плановое ТО, обслуживание Geely и Chery. Прайс и оценка по фото.',render:home},
    {route:catalogRoute,name:'Услуги и цены',title:'Услуги и цены СТО «НЕМАН» в Екатеринбурге',description:'Прайс автосервиса «НЕМАН»: кузовной ремонт и покраска, диагностика, ремонт двигателя, подвески и коробки передач, плановое ТО и шиномонтаж.',render:catalog},
    {route:chineseService.route,name:chineseService.name,title:chineseService.title,description:chineseService.description,render:chinesePage},
    ...services.map(service=>({route:service.route,name:service.name,title:service.name+' в Екатеринбурге — СТО «НЕМАН»',description:service.description,active:catalogRoute,render:()=>servicePage(service)})),
    {route:promoRoute,name:'Акции и скидки',description:'Акции и скидки автосервиса «НЕМАН», условия предложений и архив.',render:promo},
    {route:contactRoute,name:'Контакты и схема проезда',title:'Контакты СТО «НЕМАН» — автосервис в Екатеринбурге',description:`Адрес, телефон и график работы СТО «НЕМАН». Схема проезда к автосервису по адресу ${contact.address}.`,render:address},
    {route:reviewRoute,name:'Отзывы клиентов',description:'Отзывы клиентов об автосервисе «НЕМАН» на Флампе.',render:reviews},
  ];
  const render = page=>`<div id="neman-root" class="neman-site" data-home-url="${url('/')}">
    <a class="nm-skip" href="#nm-main">К содержанию</a>${header(page.active||page.route)}
    <main id="nm-main">${page.render()}</main>${footer()}${callbackDialog()}</div>`;
  return {pages,render,notFound,staticFile};
}

async function write(target,body) {
  await mkdir(path.dirname(target),{recursive:true});
  await writeFile(target,body.replace(/[ \t]+$/gm,'').trimEnd()+'\n','utf8');
}
const preview = renderer('preview');
const canonical = route => new URL(route,siteOrigin).href;
const business = {
  '@context':'https://schema.org',
  '@type':'AutoRepair',
  '@id':canonical('/')+'#autorepair',
  name:brand,
  url:canonical('/'),
  telephone:contact.tel.slice(4),
  address:{
    '@type':'PostalAddress',
    addressLocality:contact.city,
    streetAddress:contact.street,
    addressCountry:'RU',
  },
  sameAs:[contact.vk],
};
function searchData(page) {
  if (page.route==='/' || page.route===contactRoute) return business;
  if (page.route!==chineseService.route&&!serviceByRoute.has(page.route)) return null;
  return {
    '@context':'https://schema.org',
    '@type':'Service',
    name:page.name,
    description:page.description,
    url:canonical(page.route),
    areaServed:{'@type':'City',name:contact.city},
    provider:{'@id':business['@id']},
  };
}
const headSearch = page => {
  if (buildPortable||page.route==='/404') return '<meta name="robots" content="noindex">';
  const data = searchData(page);
  return `<link rel="canonical" href="${esc(canonical(page.route))}">`+
    (data?`<script type="application/ld+json">${JSON.stringify(data).replace(/</g,'\\u003c')}</script>`:'');
};
const document = (page,body,staticFile)=>`<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(page.title||page.name+' — '+brand)}</title><meta name="description" content="${esc(page.description||'')}">
${headSearch(page)}
<meta name="theme-color" content="#172439"><link rel="icon" href="${staticFile('assets/logo.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${staticFile('styles.css')}"><script src="${staticFile('site.js')}${buildPortable?'?v='+scriptVersion:''}" defer></script></head><body>${body}</body></html>`;
const writePage = page => {
  const output = buildPortable?renderer('portable',page.route):preview;
  const view = output.pages.find(item=>item.route===page.route)??{...page,render:output.notFound};
  return write(path.join(dist,fileAt(page.route)),document(view,output.render(view),output.staticFile));
};
await mkdir(dist,{recursive:true});
await cp(path.join(src,'assets'),path.join(dist,'assets'),{recursive:true});
await Promise.all([
  write(path.join(dist,'styles.css'),css),
  write(path.join(dist,'site.js'),js),
  ...preview.pages.map(writePage),
  writePage({route:'/404',name:'Страница не найдена'}),
  ...(buildPortable?[writeFile(path.join(dist,'.nojekyll'),'')]:[
    write(path.join(dist,'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: '+canonical('/sitemap.xml')),
    write(path.join(dist,'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n'+
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
      preview.pages.map(page=>`  <url><loc>${esc(canonical(page.route))}</loc></url>`).join('\n')+'\n</urlset>'),
  ]),
]);
if (buildTilda) {
  const transfer = renderer('tilda');
  const displayFont = await readFile(path.join(src,'assets','southghetto.ttf'));
  const transferCss = css.replace('assets/southghetto.ttf','data:font/ttf;base64,'+displayFont.toString('base64'));
  const mapping = transfer.pages.map(page=>({
    title:page.title||page.name+' — '+brand,
    description:page.description, route:page.route, tildaRoute:tildaAlias(page.route),
    block:page.route==='/'?'blocks/index.html':'blocks/'+tildaAlias(page.route).slice(1)+'.html',
  }));
  await Promise.all([
    write(path.join(tilda,'site-head.html'), '<style>\n'+transferCss+'\n</style>\n<script>\n'+js+'\n</script>'),
    ...transfer.pages.map((page,index)=>write(path.join(tilda,mapping[index].block),transfer.render(page))),
    write(path.join(tilda,'pages.json'),JSON.stringify(mapping,null,2)),
    write(path.join(tilda,'redirects.tsv'), 'Старый адрес\tАдрес на Tilda\n'+mapping.filter(x=>x.route!==x.tildaRoute).map(x=>x.route+'\t'+x.tildaRoute).join('\n')),
  ]);
}
console.log(`Готово: ${preview.pages.length} страниц, ${services.length} прайсов, ${priceData.zones.length} точек на схеме.`);
