(()=>{
const el=id=>document.getElementById(id),safe=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
el('newBranch').insertAdjacentHTML('afterend','<button class="chip" id="boardOpen">Доска</button><button class="chip" id="sheetOpen">Таблица и шаблоны</button>');
const d=document.createElement('dialog');d.className='ax';d.style.width='min(96vw,1220px)';d.onkeydown=v=>v.stopPropagation();document.body.appendChild(d);
function open(html){d.innerHTML='<div class="rowx"><strong>Мои дела</strong><button id="xClose">Закрыть</button></div>'+html;el('xClose').onclick=()=>d.close();if(!d.open)d.showModal()}
const columns=['Входящие','В работе','Запланировано','Ожидание','Выполнено'];
function board(){
 const list=tasks.filter(t=>!isArchived(t)).sort((a,b)=>(a.pos||0)-(b.pos||0)),stage=t=>t.done?4:t.stage??(t.due?2:0);
 open('<div class="scrollx"><div style="display:grid;grid-template-columns:repeat(5,minmax(182px,1fr));gap:8px">'+columns.map((c,i)=>{
 const items=list.filter(t=>stage(t)===i);
 return '<div><b>'+c+' · '+items.length+'</b>'+items.map(t=>'<div class="tilex" style="margin-top:8px"><b>'+safe(t.title)+'</b><small>'+safe(t.due)+' · '+(t.checks||[]).filter(x=>x.d).length+'/'+(t.checks||[]).length+'</small><select data-i="'+list.indexOf(t)+'">'+columns.map((v,j)=>'<option '+(i===j?'selected':'')+'>'+v+'</option>').join('')+'</select><button data-row="'+list.indexOf(t)+'">Таблица</button></div>').join('')+'</div>'
 }).join('')+'</div></div>');
 d.querySelectorAll('select').forEach(s=>s.onchange=()=>{
 const t=list[s.dataset.i];if(!tasks.includes(t))return board();
 const was=t.done;t.done=s.selectedIndex===4;t.stage=t.done?0:s.selectedIndex;t.mod=Date.now();t.completedAt=t.done?t.mod:null;
 if(!was&&t.done)spawnRepeat(t);save();render();board()
 });
 d.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>sheet(list[b.dataset.row]))
}
el('boardOpen').onclick=board;
const templates={
 'Инвентаризация':[],
 'Подготовка ПК':['Железо и серийные номера','UEFI и прошивки','ОС и драйверы','Домен и GPO','Тестирование'],
 'Выдача техники':['Комплектность','Инвентарный номер','Получатель','Акт передачи'],
 'Диагностика':['Симптом и условия','Питание','Журналы','Память и диски','Повторный тест'],
 'Установка Windows':['Проверить резервную копию','Установка','Драйверы','Активация','Домен','Восстановление данных'],
 'Переговорная':['Дисплей','Камера','Микрофон','Акустика','Тестовый звонок'],
 'AV':['Источники','Коммутация','Видеотракт','Аудиотракт','Прогон мероприятия']
};
function choose(){
 const list=tasks.filter(t=>!isArchived(t)).sort((a,b)=>(a.pos||0)-(b.pos||0));
 open('<h3>Новая задача</h3><div class="rowx" id="templates">'+Object.keys(templates).map(n=>'<button>'+n+'</button>').join('')+'</div><h3>Открыть таблицу задачи</h3><div id="existing" class="rowx">'+list.map(t=>'<button>'+safe(t.title)+'</button>').join('')+'</div>');
 [...el('existing').children].forEach((b,i)=>b.onclick=()=>sheet(list[i]));
 for(const b of el('templates').children)b.onclick=()=>sheet(null,b.textContent)
}
el('sheetOpen').onclick=choose;
function sheet(t,name='Инвентаризация'){
 const inv=!t&&name==='Инвентаризация',snapshot=t?.mod,cols=(t?.columns||(inv?['Кабинет','Сотрудник','Техника','Инв. №','Заметка']:['Пункт','Заметка'])).slice(),
 rows=structuredClone(t?.checks||templates[name].map(t=>({t,d:false})));
 function blank(){return {t:'',note:'',d:false,cells:[],depth:0}}
 if(!rows.length)rows.push(blank());
 const cell=(x,j)=>j===0?x.t:j===cols.length-1?x.note:(x.cells||[])[j-1],
 set=(x,j,v)=>{if(!j)x.t=v;else if(j===cols.length-1)x.note=v;else (x.cells??=[])[j-1]=v};
 open('<div class="rowx"><input class="fillx" id="wTitle" aria-label="Задача" value="'+safe(t?.title||el('taskInput').value||name)+'"><button class="sel" id="wSave">Сохранить</button></div><div class="rowx"><input id="wQuery" placeholder="Поиск по таблице"><select id="wFilter"><option>Все</option><option>Открытые</option><option>Готовые</option></select><button id="wRow">+ Строка</button><button id="wCol">+ Столбец</button><button id="wCsv">CSV</button><button id="wXls">XLSX</button><strong id="wCount"></strong></div><details><summary>Вставить диапазон из Excel</summary><textarea id="wPaste" style="width:100%" rows="4" placeholder="Без шапки, колонки через Tab"></textarea><button id="wAdd">Добавить строки</button></details><div class="scrollx" style="max-height:54vh"><table id="workGrid"></table></div><small>Редактируй заголовки прямо в таблице. Сортировка меняет только вид. Файлы хранятся на этом устройстве. Для сканирования сначала выбери ячейку.</small><p class="hotx" id="wErr"></p>');
 let sort=-1,dir=1,target;
 function paint(){
 const visible=rows.map((x,i)=>({x,i})).filter(({x})=>(!el('wFilter').selectedIndex||!!x.d===(el('wFilter').selectedIndex===2))&&cols.map((_,j)=>cell(x,j)).join(' ').toLowerCase().includes(el('wQuery').value.toLowerCase()));
 if(sort>=0)visible.sort((a,b)=>dir*String(cell(a.x,sort)||'').localeCompare(String(cell(b.x,sort)||''),'ru',{numeric:true}));
 el('wCount').textContent=rows.filter(x=>x.d).length+' / '+rows.length;
 el('workGrid').innerHTML='<thead><tr><th>Готово</th>'+cols.map((c,j)=>'<th><div style="display:flex"><input style="width:125px" data-col="'+j+'" value="'+safe(c)+'"><button data-sort="'+j+'">'+(sort===j?dir===1?'↑':'↓':'↕')+'</button></div></th>').join('')+'<th>Файлы</th></tr></thead><tbody>'+visible.map(({x,i})=>'<tr data-i="'+i+'"><td><input type="checkbox" '+(x.d?'checked':'')+'></td>'+cols.map((_,j)=>'<td><input data-j="'+j+'" style="padding-left:'+(j?7:7+12*(x.depth||0))+'px" value="'+safe(cell(x,j))+'"></td>').join('')+'<td><div style="display:flex"><button data-attach>Файл</button>'+'<button data-scan>Скан</button>'+(x.files||[]).map((f,j)=>'<button data-file="'+j+'">'+safe(f.name)+'</button>').join('')+'</div></td></tr>').join('')+'</tbody>'
 }

 const grid=el('workGrid'),err=s=>el('wErr').textContent=s;
 grid.onfocusin=v=>{if(v.target.dataset.j!=null)target=+v.target.dataset.j};
 grid.oninput=v=>{
 const b=v.target;if(b.dataset.col!=null){cols[b.dataset.col]=b.value;return}
 const i=+b.closest('tr').dataset.i;
 if(b.type==='checkbox'){
 for(let j=i;j<checkEnd(rows,i);j++)rows[j].d=b.checked;
 checkParents(rows,i);paint()
 }else set(rows[i],+b.dataset.j,b.value)
 };
 grid.onclick=async v=>{
 const b=v.target;if(b.tagName!=='BUTTON')return;
 if(b.dataset.sort!=null){let j=+b.dataset.sort;dir=sort===j?-dir:1;sort=j;paint();return}
 const x=rows[b.closest('tr').dataset.i];
 if(b.dataset.file!=null){
 const f=x.files[b.dataset.file];try{const blob=await fileDB(f.id);if(blob)return download(blob,f.name)}catch{}err('Файл недоступен на этом устройстве');return
 }
 const scan=b.hasAttribute('data-scan'),pick=document.createElement('input');pick.type='file';
 if(scan){pick.accept='image/*';pick.capture='environment'}
 pick.onchange=async()=>{
 const file=pick.files[0];if(!file)return;
 try{
 if(scan){
 let code;
 if(window.BarcodeDetector)try{[code]=await new BarcodeDetector().detect(await createImageBitmap(file))}catch{}
 if(!code){
 if(!window.ZXingBrowser)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='zxing.js';s.onload=ok;s.onerror=no;document.head.append(s)});
 const url=URL.createObjectURL(file);
 try{code={rawValue:(await new ZXingBrowser.BrowserMultiFormatReader().decodeFromImageUrl(url)).getText()}}catch{}finally{URL.revokeObjectURL(url)}
 }
 if(!code)return err('Штрихкод не найден');
 set(x,target??Math.max(0,cols.indexOf('Инв. №')),code.rawValue)
 }else{
 const id=crypto.randomUUID();await fileDB(id,file);(x.files??=[]).push({id,name:file.name})
 }
 paint()
 }catch{err('Ошибка чтения или сохранения файла')}
 };pick.click()
 };
 el('wQuery').oninput=el('wFilter').onchange=paint;
 el('wRow').onclick=()=>{el('wQuery').value='';el('wFilter').selectedIndex=0;sort=-1;rows.push(blank());paint();grid.querySelector('tbody tr:last-child [data-j]').focus()};
 function col(){cols.splice(cols.length-1,0,'Поле '+cols.length)}
 el('wCol').onclick=()=>{col();paint()};
 const empty=x=>!cols.some((_,j)=>cell(x,j)?.trim())&&!x.files?.length;
 el('wAdd').onclick=()=>{
 const lines=el('wPaste').value.split(/\r?\n/).filter(s=>s.trim());if(!lines.length)return;
 if(rows.length===1&&empty(rows[0]))rows.pop();
 for(const l of lines){const x=blank(),a=l.split('\t');while(cols.length<a.length)col();a.forEach((v,j)=>set(x,j,v));rows.push(x)}
 el('wPaste').value='';paint()
 };
 const table=()=>[['Готово',...cols],...rows.filter(x=>!empty(x)).map(x=>[x.d?'Да':'Нет',...cols.map((_,j)=>cell(x,j)||'')])];
 el('wCsv').onclick=()=>download(new Blob(['\uFEFF'+table().map(a=>a.map(v=>'"'+v.replace(/^[\s]*[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(';')).join('\r\n')],{type:'text/csv'}),'AlexTask.csv');
 el('wXls').onclick=()=>download(xlsx(table()),'AlexTask.xlsx');
 el('wSave').onclick=()=>{
 const title=el('wTitle').value.trim(),valid=rows.filter(x=>!empty(x));
 if(!title||!valid.length||valid.some(x=>!x.t?.trim()))return err('Заполни название задачи и первый столбец каждой строки');
 if(t&&(!tasks.includes(t)||t.mod!==snapshot))return err('Задача изменилась. Выгрузи таблицу перед повторным открытием.');
 if(!t){const id=Date.now();t={id,created:id,done:false,cat:pickedCat,sub:pickedSub,due:el('dateInput').value||null};bumpTop(t);tasks.push(t)}
 Object.assign(t,{title,checks:valid,columns:cols,updatedAt:Date.now(),mod:Date.now()});save();render();d.close()
 };paint()
}
function fileDB(id,file){
 return new Promise((ok,no)=>{
 const req=indexedDB.open('AlexTaskFiles',1);req.onupgradeneeded=()=>req.result.createObjectStore('files');req.onerror=no;
 req.onsuccess=()=>{const db=req.result,tx=db.transaction('files',file?'readwrite':'readonly'),s=tx.objectStore('files'),r=file?s.put(file,id):s.get(id);tx.oncomplete=()=>{db.close();ok(r.result)};tx.onabort=no}
 })
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
// Минимальный OOXML. Строковые ячейки сохраняют ведущие нули и не исполняют формулы.
function xlsx(rows){
 const ns='http://schemas.openxmlformats.org/',sheet=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships',
 link=(type,path)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+path+'"/></Relationships>',
 files={
 '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':link('officeDocument','xl/workbook.xml'),
 'xl/workbook.xml':'<workbook xmlns="'+sheet+'" xmlns:r="'+rel+'"><sheets><sheet name="AlexTask" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+sheet+'"><cols><col min="1" max="'+rows[0].length+'" width="25" customWidth="1"/></cols><sheetData>'+rows.map(a=>'<row>'+a.map(v=>'<c t="inlineStr"><is><t xml:space="preserve">'+safe(v).replace(/[\x00-\x08\x0b-\x1f]/g,'').replace(/>/g,'&gt;')+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>'
 };
 const enc=new TextEncoder(),word=x=>[x&255,x>>8&255],int=x=>[...word(x),...word(x>>>16)],parts=[],central=[];let off=0;
 for(const [name,value] of Object.entries(files)){
 const n=enc.encode(name),data=enc.encode(value);let crc=-1;
 for(const b of data){crc^=b;for(let i=8;i;i--)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const h=[20,0,0,0,0,0,0,0,33,0,...int(~crc),...int(data.length),...int(data.length),...word(n.length),0,0];
 parts.push(Uint8Array.from([80,75,3,4,...h,...n]),data);
 central.push(80,75,1,2,20,0,...h,...Array(10).fill(0),...int(off),...n);off+=30+n.length+data.length
 }
 return new Blob([...parts,Uint8Array.from(central),Uint8Array.from([80,75,5,6,0,0,0,0,5,0,5,0,...int(central.length),...int(off),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
})();
