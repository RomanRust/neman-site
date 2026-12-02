const city = 'Екатеринбург';
const street = 'ул. Кислородная, 8Л';
const yandexOrgId = '1039534798';

export const contact = {
  phone: '+7 (343) 384-85-50',
  tel: 'tel:+73433848550',
  secondaryPhone: '+7 (343) 384-85-05',
  secondaryTel: 'tel:+73433848505',
  city,
  street,
  address: city + ', ' + street,
  schedule: 'Пн–сб, 09:00–19:30',
  email: 'neman@neman96.ru',
  telegram: 'https://t.me/NemanEkbService_bot',
  telegramContact: 'https://t.me/+79122421084',
  whatsapp: 'https://wa.me/79193756400',
  max: 'https://max.ru/u/f9LHodD0cOJ6kAdET9kl-6Nt7bwzyi29HErz7mQBNWojZgvoU7DXGL-TMWI',
  vk: 'https://vk.com/avtoservis_ekaterinburg',
  dsg: 'https://t.me/+79226044416',
  flamp: 'https://ekaterinburg.flamp.ru/firm/neman_sto_polnogo_cikla-1267165676212512#reviews',
  flampReview: 'https://ekaterinburg.flamp.ru/addreview/1267165676212512',
  flampWidget: 'https://widget.flamp.ru/?id=1267165676212512&type=responsive-new&count=3&orientation=landscape',
  agreement: 'https://ru.envybox.io/agreement/callback/233225/296033/',
  map: `https://yandex.ru/maps/org/neman/${yandexOrgId}/`,
  mapWidget: `https://yandex.ru/map-widget/v1/?ll=60.616638%2C56.864069&mode=search&oid=${yandexOrgId}&ol=biz&z=17`,
};

const bodyDirectory = '/kuzovnoy-remont/remont-i-pokraska-';
const mechanicDirectory = '/mekhanicheskij-remont/';

export const services = [
  ['/kuzovnoj_remont', 'Кузовной ремонт', 'body', 'car', 'body-car', 'Восстанавливаем кузов после повреждений. Выполняем локальный ремонт, покраску, восстановление геометрии, ремонт и замену стёкол.'],
  [bodyDirectory+'bampera', 'Ремонт и покраска бампера', 'body', 'spray', 'body-car', 'Ремонтируем передний и задний бамперы, устраняем сколы, царапины и небольшие повреждения. В прайсе отдельно указаны окраска, снятие, установка и материалы.'],
  [bodyDirectory+'dveri', 'Ремонт и покраска двери', 'body', 'spray', 'body-car', 'Восстанавливаем и красим двери. Стоимость зависит от материала и состояния детали, объёма подготовки и необходимости снятия.'],
  [bodyDirectory+'kryla', 'Ремонт и покраска крыла', 'body', 'spray', 'body-car', 'Ремонтируем передние и задние крылья, выполняем локальную покраску. В прайсе отдельно указаны работы с пластиковыми и алюминиевыми деталями.'],
  [bodyDirectory+'kryshki-bagazhnika', 'Ремонт и покраска крышки багажника', 'body', 'spray', 'body-car', 'Восстанавливаем крышку багажника после повреждений, готовим поверхность и подбираем цвет для покраски.'],
  [bodyDirectory+'kapota', 'Ремонт и покраска капота', 'body', 'spray', 'body-car', 'Устраняем повреждения капота, восстанавливаем покрытие. В прайсе есть цены на локальный ремонт и работы с деталями из разных материалов.'],
  [bodyDirectory+'kryshi', 'Ремонт и покраска крыши', 'body', 'spray', 'body-car', 'Восстанавливаем поверхность крыши и лакокрасочное покрытие. По фото можно заранее обсудить объём работ.'],
  [bodyDirectory+'poroga', 'Ремонт и покраска порога', 'body', 'spray', 'body-car', 'Ремонтируем пороги, устраняем локальные повреждения и восстанавливаем лакокрасочное покрытие.'],
  [mechanicDirectory+'remont-pnevmopodveski', 'Ремонт пневмоподвески', 'mechanic', 'car-suspension', 'air-suspension', 'Диагностируем пневмоподвеску, обслуживаем открытые и замкнутые системы, меняем пневмобаллоны, стойки и датчики.'],
  [mechanicDirectory+'remont-khodovoj-chasti', 'Ремонт ходовой части', 'mechanic', 'car-suspension', 'body-car', 'Проверяем ходовую часть, обслуживаем подвеску и рулевое управление. Прайс разбит по работам и классам автомобилей.'],
  [mechanicDirectory+'remont-dvigatelya', 'Ремонт двигателя', 'mechanic', 'engine', 'engine', 'Диагностика, ремонт и обслуживание бензиновых и дизельных двигателей. В прайсе есть отдельные работы по техническому обслуживанию.'],
  [mechanicDirectory+'remont-korobki-peredach', 'Ремонт МКПП и АКПП', 'mechanic', 'manual-gearbox', 'gearbox', 'Обслуживаем и ремонтируем коробки передач. В прайсе указаны снятие, установка и сопутствующие работы с трансмиссией.'],
  [mechanicDirectory+'remont-i-zamena-korobok-dsg', 'Ремонт и замена коробок DSG', 'mechanic', 'manual-gearbox', 'gearbox', 'Ремонтируем DSG 6 и DSG 7, снимаем и устанавливаем коробки, меняем сцепление. Для этой услуги доступен отдельный контакт в Telegram.'],
  [mechanicDirectory+'tekhnicheskoe-obsluzhivanie-avtomobilya', 'Техническое обслуживание', 'mechanic', 'clipboard-list', 'body-car', 'Проводим плановое ТО автомобиля: меняем масла, технические жидкости и фильтры, выполняем диагностику. Перечень работ согласуем заранее.'],
  [mechanicDirectory+'3d-razval-skhozhdenie', '3D развал-схождение', 'mechanic', 'steering-wheel', 'align', 'Проверяем и регулируем углы установки колёс передней и задней оси. Точную стоимость подскажем по модели автомобиля и нужным регулировкам.'],
  [mechanicDirectory+'shinomontazh', 'Шиномонтаж', 'mechanic', 'wheel', 'tires', 'Снимаем, моем, перебортовываем, балансируем и устанавливаем колёса. В прайсе указана стоимость за комплект из четырёх колёс.'],
  [mechanicDirectory+'diagnostika-i-avtoelektrika', 'Диагностика и ремонт автоэлектрики', 'mechanic', 'bolt', 'body-car', 'Проверяем электронные системы автомобиля. Диагностируем и ремонтируем электрооборудование, системы зажигания, безопасности и вентиляции.'],
].map(([route, name, category, icon, asset, description]) => ({
  route, name, category, icon, asset, description,
  slug: route.split('/').at(-1),
}));

export const chineseService = {
  route: '/remont-geely-chery',
  label: 'Geely и Chery',
  name: 'Ремонт и ТО Geely и Chery',
  title: 'Ремонт и ТО Geely и Chery в Екатеринбурге — СТО «НЕМАН»',
  description: 'СТО для китайских автомобилей Geely и Chery в Екатеринбурге. Плановое ТО, диагностика, ремонт двигателя, коробки передач, подвески, электрики и кузова.',
  groups: [
    {name:'Плановое ТО',icon:'clipboard-list',text:'Замена масел, фильтров и технических жидкостей. Перечень работ зависит от модели и пробега.',routes:[mechanicDirectory+'tekhnicheskoe-obsluzhivanie-avtomobilya']},
    {name:'Диагностика и автоэлектрика',icon:'bolt',text:'Проверяем причины ошибок на приборной панели и неисправностей электронных систем.',routes:[mechanicDirectory+'diagnostika-i-avtoelektrika']},
    {name:'Двигатель и коробка передач',icon:'engine',text:'Диагностика и ремонт двигателя и трансмиссии с учётом модификации автомобиля.',routes:[mechanicDirectory+'remont-dvigatelya',mechanicDirectory+'remont-korobki-peredach']},
    {name:'Подвеска и рулевое управление',icon:'car-suspension',text:'Проверяем ходовую часть, ищем причину стуков и люфта, согласуем ремонт или замену деталей.',routes:[mechanicDirectory+'remont-khodovoj-chasti']},
    {name:'Шиномонтаж и развал-схождение',icon:'wheel',text:'Обслуживаем колёса, проверяем балансировку и регулируем углы их установки.',routes:[mechanicDirectory+'shinomontazh',mechanicDirectory+'3d-razval-skhozhdenie']},
    {name:'Кузовной ремонт и покраска',icon:'spray',text:'Устраняем локальные повреждения и восстанавливаем кузов. Для предварительной оценки можно отправить фото.',routes:['/kuzovnoj_remont']},
  ],
};

export const promotions = [
  {
    id: 'pokraska', date: '2026-01-31', icon: 'spray',
    name: 'Окраска одной детали в подарок',
    condition: 'При окраске трёх и более деталей работа по окраске одной детали предоставлялась бесплатно.',
    details: 'В работу входили снятие и установка детали, подготовка, окраска и полировка. Материалы и жестяночные работы оплачивались отдельно. Материалы по условиям акции стоили 2 500 ₽.',
  },
  {
    id: 'zamena-masla', date: '2023-01-31', icon: 'tool',
    name: 'Бесплатная замена масла',
    condition: 'Работа по замене масла была бесплатной при использовании расходников автосервиса.',
    details: 'Предложение было ограничено.',
  },
  {
    id: 'filtr-v-podarok', date: '2022-08-01', icon: 'tag',
    name: 'Масляный фильтр в подарок',
    condition: 'Фильтр предоставлялся в подарок при техническом обслуживании в «НЕМАН».',
    details: 'Предложение было ограничено.',
  },
];

export const supportedAirSuspension = [
  ['Volkswagen', 'Touareg, Phaeton'], ['Audi', 'Allroad, A6, A7, A8, Q5, Q7'],
  ['Porsche', 'Cayenne, Panamera'], ['Hyundai', 'Genesis, Equus'],
];
