// GADS_IMAGENES y GADS_VIDEOS: carpetas con los archivos que nombra campanas.mjs.
// envkit run -p google_ads_manager -- node google-ads/armar.mjs <id-de-cuenta> <paso> [--validar]
// Pasos: medicion | busqueda | videos | pmax | vestir | estado. Se puede repetir: lo que ya existe no se duplica.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { busqueda, conversiones, pmax, revisar } from './campanas.mjs';

const [, , cuentaCruda, paso, ...opciones] = process.argv;
const CUENTA = (cuentaCruda ?? '').replace(/\D/g, '');
const VALIDAR = opciones.includes('--validar');
const PROHIBIDAS = ['4869983637', '4241209086', '2236401582'];
if (!/^\d{10}$/.test(CUENTA) || PROHIBIDAS.includes(CUENTA)) throw new Error('Pasá el ID de la cuenta Metal Wailers (nunca APEX, ApostillasYa ni el administrador).');

const e = process.env;
const API = 'https://googleads.googleapis.com';
const VERSION = 'v25';
const IMAGENES = e.GADS_IMAGENES;
const VIDEOS = e.GADS_VIDEOS;

const token = (await (await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({ client_id: e.GOOGLE_ADS_CLIENT_ID, client_secret: e.GOOGLE_ADS_CLIENT_SECRET, refresh_token: e.GOOGLE_ADS_REFRESH_TOKEN, grant_type: 'refresh_token' }),
})).json()).access_token;
const CABECERAS = { Authorization: `Bearer ${token}`, 'developer-token': e.GOOGLE_ADS_DEVELOPER_TOKEN, 'login-customer-id': e.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/\D/g, '') };

async function pedir(ruta, cuerpo) {
  const r = await fetch(`${API}/${VERSION}/customers/${CUENTA}/${ruta}`, { method: 'POST', headers: { ...CABECERAS, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const errores = (j.error?.details ?? []).flatMap((d) => d.errors ?? []).map((x) => `${Object.values(x.errorCode ?? {})[0]}: ${x.message} @ ${(x.location?.fieldPathElements ?? []).map((p) => p.fieldName + (p.index ?? '')).join('.')} ${x.trigger?.stringValue ?? ''}`);
    throw new Error(`${ruta} ${r.status}\n${errores.slice(0, 20).join('\n') || JSON.stringify(j).slice(0, 800)}`);
  }
  return j;
}
const leer = async (query) => (await pedir('googleAds:search', { query })).results ?? [];
const mutar = (ops, extra = {}) => pedir('googleAds:mutate', { mutateOperations: ops, validateOnly: VALIDAR, ...extra });
const rn = (tipo, id) => `customers/${CUENTA}/${tipo}/${id}`;
const micros = (n) => String(n * 1_000_000);

const cuenta = (await leer('SELECT customer.descriptive_name, customer.currency_code, customer.time_zone, customer.auto_tagging_enabled FROM customer'))[0].customer;
if (!/metal\s*wailers/i.test(cuenta.descriptiveName ?? '')) throw new Error(`La cuenta ${CUENTA} se llama "${cuenta.descriptiveName}", no es Metal Wailers.`);
console.log(`${cuenta.descriptiveName} · ${cuenta.currencyCode} · ${cuenta.timeZone}${VALIDAR ? ' · sólo validar' : ''}`);

const fallas = revisar();
if (fallas.length) throw new Error(fallas.join('\n'));

async function imagen(nombre) {
  const ya = await leer(`SELECT asset.resource_name FROM asset WHERE asset.type = 'IMAGE' AND asset.name = '${nombre}'`);
  if (ya[0]) return ya[0].asset.resourceName;
  const r = await mutar([{ assetOperation: { create: { name: nombre, type: 'IMAGE', imageAsset: { data: readFileSync(join(IMAGENES, nombre)).toString('base64') } } } }]);
  return VALIDAR ? null : r.mutateOperationResponses[0].assetResult.resourceName;
}

const metaDeConversion = async (claves) => {
  const nombre = `Meta · ${claves.map((c) => conversiones.find((x) => x.clave === c).nombre).join(' + ')}`;
  const ya = await leer(`SELECT custom_conversion_goal.resource_name FROM custom_conversion_goal WHERE custom_conversion_goal.name = '${nombre}'`);
  if (ya[0]) return ya[0].customConversionGoal.resourceName;
  const acciones = await leer('SELECT conversion_action.resource_name, conversion_action.name FROM conversion_action');
  const elegidas = claves.map((c) => acciones.find((a) => a.conversionAction.name === conversiones.find((x) => x.clave === c).nombre)?.conversionAction.resourceName);
  if (elegidas.some((x) => !x)) throw new Error('Faltan las conversiones: corré primero el paso medicion.');
  const r = await mutar([{ customConversionGoalOperation: { create: { name: nombre, conversionActions: elegidas, status: 'ENABLED' } } }]);
  return r.mutateOperationResponses?.[0]?.customConversionGoalResult?.resourceName;
};

async function fijarMeta(campania, claves) {
  const id = campania.split('/').pop();
  await mutar([{ conversionGoalCampaignConfigOperation: { update: { resourceName: rn('conversionGoalCampaignConfigs', id), customConversionGoal: await metaDeConversion(claves) }, updateMask: 'customConversionGoal' } }]);
  const metas = await leer(`SELECT campaign_conversion_goal.resource_name, campaign_conversion_goal.biddable FROM campaign_conversion_goal WHERE campaign.id = ${id}`);
  const apagar = metas.filter((m) => m.campaignConversionGoal.biddable).map((m) => ({ campaignConversionGoalOperation: { update: { resourceName: m.campaignConversionGoal.resourceName, biddable: false }, updateMask: 'biddable' } }));
  if (apagar.length) await mutar(apagar);
}

const zona = (camp, z) => ({ campaignCriterionOperation: { create: { campaign: camp, proximity: { geoPoint: { latitudeInMicroDegrees: Math.round(z.lat * 1e6), longitudeInMicroDegrees: Math.round(z.lng * 1e6) }, radius: z.km, radiusUnits: 'KILOMETERS' } } } });
const idioma = (camp) => ({ campaignCriterionOperation: { create: { campaign: camp, language: { languageConstant: 'languageConstants/1003' } } } });
const negativa = (camp, text) => ({ campaignCriterionOperation: { create: { campaign: camp, negative: true, keyword: { text, matchType: 'PHRASE' } } } });
const palabra = (k) => (k.startsWith('[') ? { text: k.slice(1, -1), matchType: 'EXACT' } : { text: k.slice(1, -1), matchType: 'PHRASE' });
const existe = async (nombre) => (await leer(`SELECT campaign.resource_name FROM campaign WHERE campaign.name = '${nombre}' AND campaign.status != 'REMOVED'`))[0]?.campaign.resourceName;

function presupuesto(id, nombre, monto) {
  return { campaignBudgetOperation: { create: { resourceName: rn('campaignBudgets', id), name: `${nombre} · diario`, deliveryMethod: 'STANDARD', amountMicros: micros(monto), explicitlyShared: false } } };
}

async function medicion() {
  await mutar([{ customerOperation: { update: { resourceName: `customers/${CUENTA}`, autoTaggingEnabled: true, finalUrlSuffix: 'utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_term={keyword}' }, updateMask: 'autoTaggingEnabled,finalUrlSuffix' } }]);
  const hay = (await leer('SELECT conversion_action.name FROM conversion_action')).map((x) => x.conversionAction.name);
  const ops = conversiones.filter((c) => !hay.includes(c.nombre)).map((c) => ({
    conversionActionOperation: { create: { name: c.nombre, type: 'WEBPAGE', category: c.categoria, status: 'ENABLED', countingType: c.cuenta, primaryForGoal: c.principal, clickThroughLookbackWindowDays: 60, valueSettings: { defaultValue: 0, defaultCurrencyCode: 'ARS', alwaysUseDefaultValue: false } } },
  }));
  if (ops.length) await mutar(ops);
  if (VALIDAR) return;
  const filas = await leer("SELECT conversion_action.name, conversion_action.tag_snippets FROM conversion_action WHERE conversion_action.type = 'WEBPAGE'");
  const etiquetas = {};
  for (const { conversionAction: a } of filas) {
    const c = conversiones.find((x) => x.nombre === a.name);
    const envio = JSON.stringify(a.tagSnippets ?? []).match(/AW-\d+\/[\w-]+/)?.[0];
    if (c && envio) etiquetas[c.clave] = envio;
  }
  writeFileSync(new URL('./etiquetas.json', import.meta.url), `${JSON.stringify(etiquetas, null, 2)}\n`);
  console.log(etiquetas);
}

async function armarBusqueda(c) {
  if (await existe(c.nombre)) return console.log(`ya existe: ${c.nombre}`);
  const camp = rn('campaigns', -2);
  const ops = [
    presupuesto(-1, c.nombre, c.presupuesto),
    { campaignOperation: { create: {
      resourceName: camp, name: c.nombre, status: 'PAUSED', advertisingChannelType: 'SEARCH', campaignBudget: rn('campaignBudgets', -1),
      targetSpend: { cpcBidCeilingMicros: micros(c.topeClic) },
      networkSettings: { targetGoogleSearch: true, targetSearchNetwork: false, targetContentNetwork: false, targetPartnerSearchNetwork: false },
      geoTargetTypeSetting: { positiveGeoTargetType: 'PRESENCE', negativeGeoTargetType: 'PRESENCE' },
      assetAutomationSettings: [{ assetAutomationType: 'TEXT_ASSET_AUTOMATION', assetAutomationStatus: 'OPTED_OUT' }],
      containsEuPoliticalAdvertising: 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING',
    } } },
    zona(camp, c.zona), idioma(camp), ...c.negativas.map((x) => negativa(camp, x)),
  ];
  for (const d of c.horario?.dias ?? []) ops.push({ campaignCriterionOperation: { create: { campaign: camp, adSchedule: { dayOfWeek: d, startHour: c.horario.de, startMinute: 'ZERO', endHour: c.horario.a, endMinute: 'ZERO' } } } });
  let id = -10;
  for (const g of c.grupos) {
    const grupo = rn('adGroups', id--);
    ops.push({ adGroupOperation: { create: { resourceName: grupo, campaign: camp, name: g.n, status: 'ENABLED', type: 'SEARCH_STANDARD' } } });
    for (const k of g.kw) ops.push({ adGroupCriterionOperation: { create: { adGroup: grupo, status: 'ENABLED', keyword: palabra(k) } } });
    ops.push({ adGroupAdOperation: { create: { adGroup: grupo, status: 'ENABLED', ad: { finalUrls: [g.url], responsiveSearchAd: {
      headlines: [...g.t, ...c.comunes.t].slice(0, 15).map((text) => ({ text })),
      descriptions: [...g.d, ...c.comunes.d].slice(0, 4).map((text) => ({ text })), path1: g.ruta[0], path2: g.ruta[1],
    } } } } });
  }
  const sumar = (asset, fieldType) => {
    const a = rn('assets', id--);
    ops.push({ assetOperation: { create: { resourceName: a, ...asset } } }, { campaignAssetOperation: { create: { campaign: camp, asset: a, fieldType } } });
  };
  for (const [linkText, description1, description2, url] of c.enlaces) sumar({ finalUrls: [url], sitelinkAsset: { linkText, description1, description2 } }, 'SITELINK');
  for (const calloutText of c.destacados) sumar({ calloutAsset: { calloutText } }, 'CALLOUT');
  sumar({ structuredSnippetAsset: { header: c.fragmento[0], values: c.fragmento[1] } }, 'STRUCTURED_SNIPPET');
  const r = await mutar(ops);
  if (VALIDAR) return console.log(`válida: ${c.nombre} (${ops.length} operaciones)`);
  const real = r.mutateOperationResponses.find((x) => x.campaignResult).campaignResult.resourceName;
  await fijarMeta(real, c.conversiones);
  console.log(`creada: ${c.nombre} (${ops.length} operaciones)`);
}

// Google lo rechaza (CUSTOMER_NOT_VERIFIED) hasta que Santi verifique el negocio; las fotos (AD_IMAGE), en una cuenta recién creada.
async function vestir() {
  for (const c of busqueda) {
    const campania = await existe(c.nombre);
    await marca(campania, c.marca).catch((x) => console.log(`marca de ${c.nombre}: ${x.message}`));
    for (const n of c.imagenes) {
      const asset = await imagen(n);
      await mutar([{ campaignAssetOperation: { create: { campaign: campania, asset, fieldType: 'AD_IMAGE' } } }]).catch((x) => console.log(`foto ${n}: ${x.message}`));
    }
  }
}

async function marca(campania, m) {
  const logo = await imagen(m.logo);
  await mutar([
    { assetOperation: { create: { resourceName: rn('assets', -1), textAsset: { text: m.nombre } } } },
    { campaignAssetOperation: { create: { campaign: campania, asset: rn('assets', -1), fieldType: 'BUSINESS_NAME' } } },
    { campaignAssetOperation: { create: { campaign: campania, asset: logo, fieldType: 'BUSINESS_LOGO' } } },
  ]);
}

const REGISTRO = new URL('./videos.json', import.meta.url);
const subidos = () => (existsSync(REGISTRO) ? JSON.parse(readFileSync(REGISTRO, 'utf8')) : {});

async function videos() {
  const s = subidos();
  for (const [ruta, titulo, conIA] of pmax.videos) {
    if (s[titulo]) continue;
    const datos = readFileSync(join(VIDEOS, ruta));
    const inicio = await fetch(`${API}/resumable/upload/v26/customers/${CUENTA}/youTubeVideoUploads:create`, {
      method: 'POST',
      headers: { ...CABECERAS, 'content-type': 'application/json', 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start', 'X-Goog-Upload-Header-Content-Length': String(datos.length) },
      body: JSON.stringify({ customer_id: CUENTA, you_tube_video_upload: { video_title: titulo, video_description: 'Fogoneros de hierro hechos en nuestro taller. https://www.fogonerosmw.com.ar', video_privacy: 'UNLISTED', video_content_metadata: { generative_content_disclosure: conIA ? 'GENERATIVE_CONTENT' : 'NON_GENERATIVE_CONTENT' } } }),
    });
    const destino = inicio.headers.get('x-goog-upload-url');
    if (!destino) { console.log(`${basename(ruta)}: ${inicio.status} ${(await inicio.text()).replace(/\s+/g, ' ').slice(0, 400)}`); continue; }
    const fin = await fetch(destino, { method: 'PUT', headers: { Authorization: CABECERAS.Authorization, 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: datos });
    const j = await fin.json();
    if (!fin.ok || !j.resourceName) { console.log(`${basename(ruta)}: ${fin.status} ${JSON.stringify(j).slice(0, 400)}`); continue; }
    s[titulo] = j.resourceName;
    writeFileSync(REGISTRO, `${JSON.stringify(s, null, 2)}\n`);
  }
  await estadoVideos();
}
async function estadoVideos() {
  const filas = await leer('SELECT you_tube_video_upload.resource_name, you_tube_video_upload.video_id, you_tube_video_upload.state FROM you_tube_video_upload');
  const s = Object.entries(subidos());
  const lista = filas.map((f) => ({ ...f.youTubeVideoUpload, titulo: s.find(([, r]) => r === f.youTubeVideoUpload.resourceName)?.[0] }));
  lista.forEach((v) => console.log(v.state, v.videoId, v.titulo ?? 'sin registrar', v.resourceName));
  return lista.filter((v) => v.titulo);
}

async function armarPmax() {
  if (await existe(pmax.nombre)) return console.log(`ya existe: ${pmax.nombre}`);
  const listos = (await estadoVideos()).filter((v) => v.state === 'PROCESSED');
  const fotos = {};
  for (const n of [pmax.marca.logo, ...pmax.horizontales, ...pmax.cuadradas, ...pmax.verticales]) fotos[n] = await imagen(n);
  const camp = rn('campaigns', -2);
  const grupo = rn('assetGroups', -3);
  let id = -10;
  const ops = [
    presupuesto(-1, pmax.nombre, pmax.presupuesto),
    { campaignOperation: { create: {
      resourceName: camp, name: pmax.nombre, status: 'PAUSED', advertisingChannelType: 'PERFORMANCE_MAX', campaignBudget: rn('campaignBudgets', -1),
      maximizeConversions: {}, brandGuidelinesEnabled: true,
      geoTargetTypeSetting: { positiveGeoTargetType: 'PRESENCE', negativeGeoTargetType: 'PRESENCE' },
      assetAutomationSettings: ['TEXT_ASSET_AUTOMATION', 'FINAL_URL_EXPANSION_TEXT_ASSET_AUTOMATION'].map((assetAutomationType) => ({ assetAutomationType, assetAutomationStatus: 'OPTED_OUT' })),
      containsEuPoliticalAdvertising: 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING',
    } } },
    { assetOperation: { create: { resourceName: rn('assets', -4), textAsset: { text: pmax.marca.nombre } } } },
    { campaignAssetOperation: { create: { campaign: camp, asset: rn('assets', -4), fieldType: 'BUSINESS_NAME' } } },
    { campaignAssetOperation: { create: { campaign: camp, asset: fotos[pmax.marca.logo], fieldType: 'LOGO' } } },
    zona(camp, pmax.zona), idioma(camp), ...pmax.negativas.map((x) => negativa(camp, x)),
  ];
  const enlaces = [];
  const poner = (asset, fieldType) => enlaces.push({ assetGroupAssetOperation: { create: { assetGroup: grupo, asset, fieldType } } });
  const texto = (lista, tipo) => lista.forEach((text) => { const a = rn('assets', id--); ops.push({ assetOperation: { create: { resourceName: a, textAsset: { text } } } }); poner(a, tipo); });
  texto(pmax.titulos, 'HEADLINE'); texto(pmax.largos, 'LONG_HEADLINE'); texto(pmax.descripciones, 'DESCRIPTION');
  pmax.horizontales.forEach((n) => poner(fotos[n], 'MARKETING_IMAGE'));
  pmax.cuadradas.forEach((n) => poner(fotos[n], 'SQUARE_MARKETING_IMAGE'));
  pmax.verticales.forEach((n) => poner(fotos[n], 'PORTRAIT_MARKETING_IMAGE'));
  for (const v of listos) { const a = rn('assets', id--); ops.push({ assetOperation: { create: { resourceName: a, name: v.titulo, youtubeVideoAsset: { youtubeVideoId: v.videoId } } } }); poner(a, 'YOUTUBE_VIDEO'); }
  ops.push({ assetGroupOperation: { create: { resourceName: grupo, campaign: camp, name: 'Fogoneros · asado y patio', finalUrls: [pmax.url], status: 'ENABLED' } } }, ...enlaces);
  pmax.temas.forEach((text) => ops.push({ assetGroupSignalOperation: { create: { assetGroup: grupo, searchTheme: { text } } } }));
  const r = await mutar(ops);
  if (VALIDAR) return console.log(`válida: ${pmax.nombre} (${ops.length} operaciones)`);
  await fijarMeta(r.mutateOperationResponses.find((x) => x.campaignResult).campaignResult.resourceName, pmax.conversiones);
  console.log(`creada en pausa: ${pmax.nombre} con ${listos.length} videos`);
}

async function estado() {
  for (const { campaign: c, campaignBudget: b } of await leer("SELECT campaign.id, campaign.name, campaign.status, campaign.primary_status, campaign.primary_status_reasons, campaign.bidding_strategy_type, campaign_budget.amount_micros FROM campaign WHERE campaign.status != 'REMOVED'")) console.log(`\n${c.status} ${c.name} #${c.id} · $${b.amountMicros / 1e6}/día · ${c.biddingStrategyType} · ${c.primaryStatus} ${(c.primaryStatusReasons ?? []).join(',')}`);
  for (const { adGroup: g, adGroupAd: a } of await leer("SELECT ad_group.name, ad_group_ad.policy_summary.approval_status, ad_group_ad.policy_summary.review_status, ad_group_ad.ad_strength FROM ad_group_ad WHERE ad_group_ad.status != 'REMOVED'")) console.log(' ', g.name, '·', a.adStrength, a.policySummary?.reviewStatus, a.policySummary?.approvalStatus);
  for (const x of [['ad_group_criterion', "ad_group_criterion.type = 'KEYWORD'"], ['campaign_criterion', "campaign_criterion.type = 'KEYWORD'"], ['campaign_asset', "campaign_asset.status = 'ENABLED'"], ['asset_group_asset', "asset_group_asset.status = 'ENABLED'"]]) console.log(' ', x[0], (await leer(`SELECT ${x[0]}.resource_name FROM ${x[0]} WHERE ${x[1]}`)).length);
}

const PASOS = { medicion, busqueda: async () => { for (const c of busqueda) await armarBusqueda(c); }, videos, pmax: armarPmax, vestir, estado };
if (!PASOS[paso]) throw new Error(`Paso desconocido: ${paso}. Usá ${Object.keys(PASOS).join(', ')}.`);
await PASOS[paso]();
