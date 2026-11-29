/** Public contact endpoint: JSON by default; iframe acknowledgement for the portfolio. */
const CONTACT_SHEET_ID = '1NsDjzWyPDo0tPIsF6lOff6AJ8UnhWY-7Zv-DxKCMgs8';
const CONTACT_SHEET_NAME = 'Sheet1';
const CONTACT_ORIGINS = ['https://ahmedomarpro.github.io', 'http://127.0.0.1:4173', 'http://localhost:4173'];
function doGet() {
  return json_({service:'portfolio-contact',ready:true,format:'json'});
}
function doPost(e) {
  let p = {}, lock;
  let iframe = false;
  let origin = CONTACT_ORIGINS[0];
  const result = {type:'portfolio-contact-result',requestId:null,ok:false};
  try {
    const isJson = !!(e && e.postData && /^application\/json\b/i.test(e.postData.type));
    if (e && e.postData && e.postData.contents.length > 16000) throw apiError_('INVALID_REQUEST','Request is too large.');
    try { p = isJson ? JSON.parse(e.postData.contents) : e && e.parameter || {}; }
    catch (_) { throw apiError_('INVALID_JSON','Request body must be valid JSON.'); }
    if (!p || typeof p !== 'object' || Array.isArray(p)) throw apiError_('INVALID_REQUEST','Request body must be an object.');
    const allowed = CONTACT_ORIGINS.indexOf(p.origin) >= 0;
    // Keep previously cached website clients working during the rollout.
    iframe = p.transport === 'iframe' || (!isJson && !p.transport && allowed);
    if (iframe && !allowed) throw apiError_('INVALID_ORIGIN','Website origin is not approved.');
    if (allowed) origin = p.origin;
    if (typeof p.requestId !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(p.requestId)) throw apiError_('INVALID_REQUEST','A unique requestId of 16–80 letters, numbers or hyphens is required.');
    result.requestId = p.requestId;
    if (p.website) throw apiError_('INVALID_REQUEST','Invalid request.');
    const name = field_(p.name,100,true,'name');
    const job = field_(p.jobTitle,120,true,'jobTitle');
    const message = field_(p.message,2000,false,'message');
    const source = field_(p.origin,300,false,'origin') || 'API';
    if (['Project inquiry','Job opportunity','Collaboration','Technical consultation','Other'].indexOf(p.type) < 0) throw apiError_('INVALID_REQUEST','Invalid type.');
    if (['Meeting','Discussion'].indexOf(p.purpose) < 0) throw apiError_('INVALID_REQUEST','purpose must be Meeting or Discussion.');
    if (p.language && ['ar','en'].indexOf(p.language) < 0) throw apiError_('INVALID_REQUEST','language must be en or ar.');
    lock = LockService.getScriptLock(); lock.waitLock(15000);
    const sheet = SpreadsheetApp.openById(CONTACT_SHEET_ID).getSheetByName(CONTACT_SHEET_NAME);
    if (!sheet) throw new Error('Destination unavailable');
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Received At','Request ID','Name','Type','Job Title','Request','Message','Language','Source']);
      sheet.setFrozenRows(1);
    }
    const found = sheet.getLastRow() > 1 && sheet.getRange(2,2,sheet.getLastRow()-1,1).createTextFinder(p.requestId).matchEntireCell(true).findNext();
    if (!found) sheet.appendRow([new Date(),p.requestId,cell_(name),p.type,cell_(job),p.purpose,cell_(message),p.language==='ar'?'ar':'en',cell_(source)]);
    result.ok = true;
    result.duplicate = !!found;
    result.message = found ? 'Request already received.' : 'Request saved successfully.';
  } catch (error) {
    result.code = error.apiCode || 'SAVE_FAILED';
    result.error = error.apiCode ? error.message : 'Unable to save this request. Please try again later.';
    if (!error.apiCode) console.error('Contact submission failed: ' + error.message);
  } finally { if (lock && lock.hasLock()) lock.releaseLock(); }
  if (!iframe) return json_(result);
  const data = JSON.stringify(result).replace(/</g,'\\u003c');
  return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><script>window.top.postMessage('+data+','+JSON.stringify(origin)+');</script>').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function json_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function apiError_(code,message) { const error = new Error(message); error.apiCode = code; return error; }
function field_(value,max,required,name) {
  if (value != null && typeof value !== 'string') throw apiError_('INVALID_REQUEST',name+' must be text.');
  const text = (value || '').trim();
  if ((required && !text) || text.length > max) throw apiError_('INVALID_REQUEST',name+' is required or exceeds the maximum length.');
  return text;
}
function cell_(text) { return /^[=+@\-\t\r]/.test(text) ? "'"+text : text; }
