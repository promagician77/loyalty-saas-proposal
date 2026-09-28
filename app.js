(function(){
'use strict';
var T={
  en:{scanT:'Scan to join',scanP:'Point your camera at the QR code on the table or counter.',scanB:'Scan the table QR',joinT:'Join our rewards',name:'Your name',phone:'Mobile number',consent:'I agree to receive offers from this merchant.',join:'Join',stamps:'stamps',points:'points',of:'of',reward:'Reward',ready:'Reward ready - show this card at the counter',code:'Your member code',codeS:'Show this to the cashier',offers:'Offers for you',noOffers:'No offers right now.',apple:'Add to Apple Wallet',google:'Add to Google Wallet',untilP:'more points to',untilS:'more stamps to'},
  fr:{scanT:'Scannez pour rejoindre',scanP:'Pointez votre caméra vers le QR code sur la table ou au comptoir.',scanB:'Scanner le QR code',joinT:'Rejoignez notre programme',name:'Votre nom',phone:'Numéro de mobile',consent:'J\'accepte de recevoir les offres de ce commerce.',join:'Rejoindre',stamps:'tampons',points:'points',of:'sur',reward:'Récompense',ready:'Récompense prête - montrez cette carte au comptoir',code:'Votre code membre',codeS:'Montrez-le à la caisse',offers:'Vos offres',noOffers:'Aucune offre pour le moment.',apple:'Ajouter à Apple Wallet',google:'Ajouter à Google Wallet',untilP:'points avant',untilS:'tampons avant'},
  ar:{scanT:'امسح للانضمام',scanP:'وجّه الكاميرا نحو رمز QR على الطاولة أو عند الكاشير.',scanB:'امسح رمز QR',joinT:'انضم إلى برنامج المكافآت',name:'الاسم',phone:'رقم الهاتف',consent:'أوافق على تلقي عروض هذا المحل.',join:'انضمام',stamps:'أختام',points:'نقاط',of:'من',reward:'المكافأة',ready:'المكافأة جاهزة - أظهر هذه البطاقة عند الكاشير',code:'رمز العضوية',codeS:'أظهره للكاشير',offers:'عروض لك',noOffers:'لا توجد عروض حالياً.',apple:'أضف إلى Apple Wallet',google:'أضف إلى Google Wallet',untilP:'نقطة متبقية للحصول على',untilS:'أختام متبقية للحصول على'}
};
var GUIDE=[['join','Join from the phone'],['earn','Stamp or add a purchase'],['redeem','Redeem a reward'],['iso','Try the other merchant\'s code'],['offer','Publish an offer']];
var ROLES=[['super','Super admin'],['owner','Merchant owner'],['staff','Cashier']];
var S,evSeq=0;

function fresh(){
  var now=Date.now(),d=86400e3;
  return {
    tenant:'atlas',role:'staff',sec:{owner:'overview',super:'tenants',staff:'scan'},lang:'fr',
    tenants:{
      atlas:{id:'atlas',name:'Café Atlas',city:'Casablanca',color:'#7A4A2A',initial:'A',plan:'Pro',status:'Active',prefix:'ATL',
        model:'stamps',goal:8,rate:10,pgoal:100,reward:'Free coffee',offers:[{t:'Morning deal',b:'Double stamps before 10am on weekdays.'}]},
      riad:{id:'riad',name:'Riad Burger',city:'Marrakech',color:'#B4471E',initial:'R',plan:'Starter',status:'Active',prefix:'RDB',
        model:'points',goal:8,rate:10,pgoal:100,reward:'Free burger',offers:[]}
    },
    customers:[
      {id:'c1',t:'atlas',name:'Salma B.',phone:'+212 6•• ••• 412',code:'ATL-4821',stamps:6,points:0,visits:14,joined:now-40*d},
      {id:'c2',t:'atlas',name:'Youssef E.',phone:'+212 6•• ••• 087',code:'ATL-3307',stamps:8,points:0,visits:9,joined:now-22*d},
      {id:'c3',t:'atlas',name:'Nadia K.',phone:'+212 7•• ••• 219',code:'ATL-5190',stamps:2,points:0,visits:3,joined:now-5*d},
      {id:'c4',t:'riad',name:'Omar T.',phone:'+212 6•• ••• 655',code:'RDB-7714',stamps:0,points:84,visits:11,joined:now-31*d},
      {id:'c5',t:'riad',name:'Imane A.',phone:'+212 6•• ••• 903',code:'RDB-2268',stamps:0,points:112,visits:7,joined:now-18*d},
      {id:'c6',t:'riad',name:'Karim L.',phone:'+212 7•• ••• 341',code:'RDB-9052',stamps:0,points:35,visits:2,joined:now-3*d}
    ],
    tx:[
      {t:'atlas',time:now-2*3600e3,cust:'Salma B.',what:'1 stamp',by:'Hind (cashier)'},
      {t:'atlas',time:now-5*3600e3,cust:'Youssef E.',what:'1 stamp',by:'Hind (cashier)'},
      {t:'riad',time:now-3*3600e3,cust:'Omar T.',what:'Purchase 120 MAD, +12 points',by:'Amine (cashier)'},
      {t:'riad',time:now-7*3600e3,cust:'Imane A.',what:'Purchase 90 MAD, +9 points',by:'Amine (cashier)'}
    ],
    week:{atlas:[21,18,25,23,30,34,0],riad:[12,15,11,19,24,28,0]},
    redeemed:{atlas:9,riad:4},
    me:{},found:null,notice:null,sheet:null,done:{},events:[]
  };
}
function $(s){return document.querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function hm(t){var d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function ten(){return S.tenants[S.tenant]}
function tr(k){return T[S.lang][k]}
function mark(k){if(!S.done[k]){S.done[k]=true;renderGuide()}}
function cust(t){return S.customers.filter(function(c){return c.t===t})}
function hasReward(c){var m=S.tenants[c.t];return m.model==='stamps'?c.stamps>=m.goal:c.points>=m.pgoal}
function emit(name,tenant,card,details){
  S.events.unshift({id:++evSeq,time:Date.now(),name:name,tenant:tenant,card:card||'-',details:details,wallet:/^(card|offer|reward)/.test(name)});
  if(S.events.length>40)S.events.length=40;
  renderEvents(true);
}
var toastT;
function toast(msg){var el=$('#ptoast');if(!el)return;el.textContent=msg;el.classList.remove('hide');clearTimeout(toastT);toastT=setTimeout(function(){el.classList.add('hide')},2600)}

/* ---------- QR-like member code ---------- */
function qr(code){
  var h=0;for(var i=0;i<code.length;i++)h=(h*31+code.charCodeAt(i))>>>0;
  var n=21,s='<svg viewBox="0 0 21 21" aria-hidden="true"><rect width="21" height="21" fill="#fff"/>';
  function finder(x,y){s+='<rect x="'+x+'" y="'+y+'" width="7" height="7" fill="#000"/><rect x="'+(x+1)+'" y="'+(y+1)+'" width="5" height="5" fill="#fff"/><rect x="'+(x+2)+'" y="'+(y+2)+'" width="3" height="3" fill="#000"/>'}
  for(var y=0;y<n;y++)for(var x=0;x<n;x++){
    if((x<8&&y<8)||(x>12&&y<8)||(x<8&&y>12))continue;
    h=(h*1103515245+12345)>>>0;if((h>>16)&1)s+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="#000"/>';
  }
  finder(0,0);finder(14,0);finder(0,14);
  return s+'</svg>';
}

/* ---------- top controls ---------- */
function renderGuide(){$('#guide').innerHTML=GUIDE.map(function(g,i){return '<li class="'+(S.done[g[0]]?'done':'')+'"><b>'+(S.done[g[0]]?'✓':i+1)+'</b>'+g[1]+'</li>'}).join('')}
function renderBar(){
  $('#tenantseg').innerHTML=['atlas','riad'].map(function(k){var m=S.tenants[k];return '<button role="radio" aria-checked="'+(S.tenant===k)+'" data-tenant="'+k+'">'+esc(m.name)+'</button>'}).join('');
  $('#roleseg').innerHTML=ROLES.map(function(r){return '<button role="radio" aria-checked="'+(S.role===r[0])+'" data-role="'+r[0]+'">'+r[1]+'</button>'}).join('');
  $('#tenantseg').parentNode.style.opacity=S.role==='super'?.45:1;
}

/* ---------- phone ---------- */
function renderPhone(){
  var m=ten(),sc=$('#pscreen');
  sc.setAttribute('dir',S.lang==='ar'?'rtl':'ltr');
  $('#lang').innerHTML=[['fr','FR'],['ar','ع'],['en','EN']].map(function(l){return '<button role="radio" aria-checked="'+(S.lang===l[0])+'" data-lang="'+l[0]+'" aria-label="'+l[0]+'">'+l[1]+'</button>'}).join('');
  var st=S.me[S.tenant],h='<div class="toast hide" id="ptoast"></div>';
  h+='<div class="brandtop"><div class="logo" style="background:'+m.color+'">'+m.initial+'</div><div><b>'+esc(m.name)+'</b><span>'+esc(m.city)+'</span></div></div>';
  if(!st||st.step==='scan'){
    h+='<div class="sticker">'+qr('JOIN-'+m.id).replace('<svg','<svg style="width:120px;height:120px"')+'<h3>'+tr('scanT')+'</h3><p>'+tr('scanP')+'</p><button class="pbtn" style="background:'+m.color+'" id="pscan">'+tr('scanB')+'</button></div>';
  }else if(st.step==='join'){
    h+='<h3 style="margin:4px 0 14px;font-size:20px">'+tr('joinT')+'</h3>';
    h+='<label class="field"><span>'+tr('name')+'</span><input id="jname" value="'+esc(st.name||'')+'" autocomplete="off"></label>';
    h+='<label class="field"><span>'+tr('phone')+'</span><div class="phonein"><em>+212</em><input id="jphone" inputmode="tel" placeholder="6 12 34 56 78" value="'+esc(st.phone||'')+'"></div></label>';
    h+='<label class="consent"><input type="checkbox" id="jconsent" checked> '+tr('consent')+'</label>';
    h+='<button class="pbtn" style="background:'+m.color+'" id="pjoin">'+tr('join')+'</button>';
  }else{
    var c=S.customers.filter(function(x){return x.id===st.cid})[0];
    h+=cardHTML(c,m);
    h+='<div class="code">'+qr(c.code)+'<div><b>'+c.code+'</b><span>'+tr('codeS')+'</span></div></div>';
    h+='<div class="ptitle">'+tr('offers')+'</div>'+(m.offers.length?m.offers.map(function(o){return '<div class="offer"><b>'+esc(o.t)+'</b>'+esc(o.b)+'</div>'}).join(''):'<div class="offer" style="color:var(--sub)">'+tr('noOffers')+'</div>');
    h+='<div class="wbtns"><button class="wbtn" data-wallet="apple"> '+tr('apple')+'</button><button class="wbtn g" data-wallet="google">'+tr('google')+'</button></div>';
  }
  $('#pview').innerHTML=h;
  renderSheet();
}
function cardHTML(c,m){
  var h='<div class="lcard" style="background:'+m.color+'"><div class="top"><span>'+esc(m.name)+'</span><span>'+esc(c.name)+'</span></div>';
  if(m.model==='stamps'){
    h+='<div class="big">'+Math.min(c.stamps,m.goal)+' <span style="font-size:16px;font-weight:500">'+tr('of')+' '+m.goal+' '+tr('stamps')+'</span></div><div class="stamps">';
    for(var i=0;i<m.goal;i++)h+='<i class="'+(i<c.stamps?'on':'')+'" style="color:'+m.color+'">'+(i<c.stamps?'☕':'')+'</i>';
    h+='</div>';
    h+=hasReward(c)?'<div class="ready">'+tr('ready')+'</div>':'<div class="small">'+(m.goal-c.stamps)+' '+tr('untilS')+' '+esc(m.reward)+'</div>';
  }else{
    h+='<div class="big">'+c.points+' <span style="font-size:16px;font-weight:500">'+tr('points')+'</span></div><div class="prog"><i style="width:'+Math.min(100,c.points/m.pgoal*100)+'%"></i></div>';
    h+=hasReward(c)?'<div class="ready">'+tr('ready')+'</div>':'<div class="small">'+(m.pgoal-c.points)+' '+tr('untilP')+' '+esc(m.reward)+'</div>';
  }
  return h+'</div>';
}
function renderSheet(){
  var el=$('#psheet');if(!S.sheet){el.innerHTML='';return}
  var st=S.me[S.tenant],c=S.customers.filter(function(x){return x.id===st.cid})[0],m=ten(),g=S.sheet==='google';
  var bal=m.model==='stamps'?c.stamps+' / '+m.goal+' stamps':c.points+' points';
  el.innerHTML='<div class="sheetbg"><div class="sheet"><h4>'+(g?'Google Wallet':'Apple Wallet')+' comes in Phase 2</h4><p>The pass will be built from this same card record, so nothing in the core changes when it\'s added:</p>'+
    '<div class="kv">'+(g?
      '<div><span>loyaltyClass</span><b>'+m.id+'-program</b></div><div><span>loyaltyObject</span><b>'+c.id+'</b></div><div><span>barcode</span><b>'+c.code+'</b></div><div><span>loyaltyPoints</span><b>'+esc(bal)+'</b></div>':
      '<div><span>passTypeIdentifier</span><b>pass.'+m.id+'.loyalty</b></div><div><span>serialNumber</span><b>'+c.id+'</b></div><div><span>barcode</span><b>'+c.code+'</b></div><div><span>balance field</span><b>'+esc(bal)+'</b></div>')+
    '</div><button class="pbtn ghost" id="sheetclose">OK</button></div></div>';
}

/* ---------- dashboards ---------- */
function sideHTML(items){
  var sec=S.sec[S.role],who=S.role==='super'?'<b>Platform</b>Super admin':'<b>'+esc(ten().name)+'</b>'+(S.role==='owner'?'Owner':'Hind, cashier');
  return '<div class="side" role="tablist"><div class="who">'+who+'</div>'+items.map(function(i){
    return '<button role="tab" data-sec="'+i[0]+'" aria-selected="'+(sec===i[0])+'"'+(i[2]?' disabled title="Not allowed for this role"':'')+'>'+i[1]+(i[2]?'<span class="lock">no access</span>':'')+'</button>'}).join('')+'</div>';
}
function renderDash(){
  var h='';
  if(S.role==='staff')h=sideHTML([['scan','Scan and reward'],['recent','Today\'s activity'],['x1','Analytics',1],['x2','Customer export',1]])+'<div class="main">'+staffMain()+'</div>';
  if(S.role==='owner')h=sideHTML([['overview','Overview'],['customers','Customers'],['program','Loyalty and rewards'],['offers','Offers'],['team','Team and roles']])+'<div class="main">'+ownerMain()+'</div>';
  if(S.role==='super')h=sideHTML([['tenants','Merchants'],['plans','Plans and limits'],['privacy','Data access']])+'<div class="main">'+superMain()+'</div>';
  $('#dash').innerHTML=h;
}
function staffMain(){
  var m=ten(),sec=S.sec.staff,h='';
  if(sec==='recent'){
    var list=S.tx.filter(function(x){return x.t===S.tenant}).sort(function(a,b){return b.time-a.time});
    h+='<div class="mh"><h3>Today\'s activity</h3><span>Only this merchant\'s data</span></div><div class="tw"><table><thead><tr><th>Time</th><th>Customer</th><th>Action</th><th>By</th></tr></thead><tbody>'+
      list.map(function(x){return '<tr><td>'+hm(x.time)+'</td><td>'+esc(x.cust)+'</td><td>'+esc(x.what)+'</td><td>'+esc(x.by)+'</td></tr>'}).join('')+'</tbody></table></div>';
    return h;
  }
  h+='<div class="mh"><h3>Scan and reward</h3><span>'+(m.model==='stamps'?'Stamp card: '+m.goal+' stamps for '+esc(m.reward):'Points: 1 point per '+m.rate+' MAD, '+m.pgoal+' for '+esc(m.reward))+'</span></div>';
  h+='<div class="scan"><input id="codein" placeholder="Member code, e.g. '+m.prefix+'-4821" aria-label="Member code"><button class="btn pri" id="find">Find</button><button class="btn" id="scanphone">Scan customer\'s phone</button></div>';
  var other=S.tenant==='atlas'?'RDB-7714':'ATL-4821';
  h+='<div class="quick">Try:'+cust(S.tenant).slice(0,3).map(function(c){return '<button data-code="'+c.code+'">'+c.code+'</button>'}).join('')+'<button data-code="'+other+'">'+other+' (other merchant)</button></div>';
  if(S.notice)h+='<div class="notice '+S.notice.k+'">'+esc(S.notice.m)+'</div>';
  var c=S.found&&S.customers.filter(function(x){return x.id===S.found})[0];
  if(c){
    h+='<div class="member"><div class="mtop"><div><b>'+esc(c.name)+'</b><small>'+c.code+' · '+c.visits+' visits · '+esc(c.phone)+'</small></div><div class="bal">'+(m.model==='stamps'?c.stamps+' / '+m.goal:c.points+' pts')+'</div></div>';
    h+=hasReward(c)?'<div class="notice ok">'+esc(m.reward)+' is ready to redeem.</div>':'';
    h+='<div class="acts">'+(m.model==='stamps'?'<button class="btn pri" id="stamp">Add 1 stamp</button>':'<input id="amount" inputmode="decimal" placeholder="Amount, MAD" aria-label="Purchase amount in MAD"><button class="btn pri" id="purchase">Add purchase</button>')+
      '<button class="btn" id="redeem"'+(hasReward(c)?'':' disabled')+'>Redeem '+esc(m.reward)+'</button></div></div>';
  }
  return h;
}
function ownerMain(){
  var m=ten(),sec=S.sec.owner,list=cust(S.tenant),h='';
  if(sec==='overview'){
    var visitsToday=S.week[S.tenant][6],w=S.week[S.tenant];
    h+='<div class="mh"><h3>Overview</h3><span>Last 7 days</span></div><div class="kpis">'+
      '<div><b>'+list.length+'</b>Members</div><div><b>'+w.reduce(function(a,b){return a+b},0)+'</b>Visits</div><div><b>'+S.redeemed[S.tenant]+'</b>Rewards redeemed</div><div><b>'+list.filter(hasReward).length+'</b>Rewards waiting</div></div>';
    var days=['Mon','Tue','Wed','Thu','Fri','Sat','Today'],mx=Math.max.apply(null,w.concat([10])),bars='';
    w.forEach(function(v,i){var bh=v/mx*110;bars+='<rect x="'+(i*60+14)+'" y="'+(120-bh)+'" width="32" height="'+bh+'" rx="4" fill="'+(i===6?m.color:'#D1D1D6')+'"/><text x="'+(i*60+30)+'" y="138" text-anchor="middle" font-size="11" fill="#6E6E73">'+days[i]+'</text><text x="'+(i*60+30)+'" y="'+(114-bh)+'" text-anchor="middle" font-size="11" fill="#1D1D1F">'+v+'</text>'});
    h+='<div class="chart"><svg viewBox="0 0 420 145" role="img" aria-label="Visits per day">'+bars+'</svg></div>';
    return h;
  }
  if(sec==='customers'){
    h+='<div class="mh"><h3>Customers</h3><span>'+list.length+' members, this merchant only</span></div><div class="tw"><table><thead><tr><th>Name</th><th>Code</th><th>Balance</th><th>Visits</th><th>Status</th></tr></thead><tbody>'+
      list.map(function(c){return '<tr><td>'+esc(c.name)+'<small>'+esc(c.phone)+'</small></td><td>'+c.code+'</td><td>'+(m.model==='stamps'?c.stamps+' / '+m.goal+' stamps':c.points+' points')+'</td><td>'+c.visits+'</td><td>'+(hasReward(c)?'<span class="pill g">Reward ready</span>':'<span class="pill">Collecting</span>')+'</td></tr>'}).join('')+'</tbody></table></div>';
    return h;
  }
  if(sec==='program'){
    h+='<div class="mh"><h3>Loyalty and rewards</h3><span>Each merchant picks one model</span></div><div class="form">'+
      '<label>Loyalty model<select id="pmodel"><option value="stamps"'+(m.model==='stamps'?' selected':'')+'>Stamp card</option><option value="points"'+(m.model==='points'?' selected':'')+'>Points per purchase</option></select></label>'+
      (m.model==='stamps'?'<label>Stamps needed for a reward<input id="pgoal" type="number" min="3" max="12" value="'+m.goal+'"></label>':
        '<div class="grid2"><label>MAD per point<input id="prate" type="number" min="1" value="'+m.rate+'"></label><label>Points for a reward<input id="ppgoal" type="number" min="10" value="'+m.pgoal+'"></label></div>')+
      '<label>Reward<input id="preward" value="'+esc(m.reward)+'"></label><div><button class="btn pri" id="psave">Save and update all cards</button></div></div>';
    h+='<p class="lead" style="margin-top:14px;font-size:14px">Rules live in the loyalty engine as a strategy per merchant, so adding a new model later (tiers, for example) doesn\'t touch the rest of the code.</p>';
    return h;
  }
  if(sec==='offers'){
    h+='<div class="mh"><h3>Offers</h3><span>Shown on every member\'s card</span></div><div class="form"><label>Title<input id="otitle" placeholder="e.g. Ramadan evenings"></label><label>Details<textarea id="obody" placeholder="What members get"></textarea></label><div><button class="btn pri" id="opub">Publish offer</button></div></div>';
    h+='<div class="tw" style="margin-top:16px"><table><tbody>'+(m.offers.length?m.offers.map(function(o,i){return '<tr><td>'+esc(o.t)+'<small>'+esc(o.b)+'</small></td><td style="text-align:right"><button class="btn" data-unoffer="'+i+'">Remove</button></td></tr>'}).join(''):'<tr><td style="color:var(--sub)">No live offers.</td></tr>')+'</tbody></table></div>';
    return h;
  }
  if(sec==='team'){
    h+='<div class="mh"><h3>Team and roles</h3><span>Checked by the API on every request</span></div><div class="tw"><table class="perm"><thead><tr><th>Permission</th><th>Owner</th><th>Manager</th><th>Cashier</th></tr></thead><tbody>'+
      [['Scan, stamp, add purchases',1,1,1],['Redeem rewards',1,1,1],['View customers',1,1,0],['Create offers',1,1,0],['Change loyalty rules',1,0,0],['Export customer data',1,0,0],['Manage team and billing',1,0,0]].map(function(r){
        return '<tr><td>'+r[0]+'</td>'+r.slice(1).map(function(v){return '<td class="'+(v?'yes':'no')+'">'+(v?'✓':'-')+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>';
    return h;
  }
}
function superMain(){
  var sec=S.sec.super,h='';
  if(sec==='tenants'){
    h+='<div class="mh"><h3>Merchants</h3><span>Platform view</span></div><div class="tw"><table><thead><tr><th>Merchant</th><th>Model</th><th>Members</th><th>Plan</th><th>Status</th></tr></thead><tbody>'+
      ['atlas','riad'].map(function(k){var m=S.tenants[k];return '<tr><td>'+esc(m.name)+'<small>'+esc(m.city)+'</small></td><td>'+(m.model==='stamps'?'Stamp card':'Points')+'</td><td>'+cust(k).length+'</td><td><select data-plan="'+k+'" aria-label="Plan for '+esc(m.name)+'"><option'+(m.plan==='Starter'?' selected':'')+'>Starter</option><option'+(m.plan==='Pro'?' selected':'')+'>Pro</option></select></td><td><span class="pill g">'+m.status+'</span></td></tr>'}).join('')+'</tbody></table></div>';
    return h;
  }
  if(sec==='plans'){
    h+='<div class="mh"><h3>Plans and limits</h3><span>Enforced by the core, billing provider plugs in</span></div><div class="tw"><table><thead><tr><th>Limit</th><th>Starter</th><th>Pro</th></tr></thead><tbody>'+
      [['Members','500','Unlimited'],['Staff accounts','2','10'],['Locations','1','5'],['Live offers','1','Unlimited'],['Analytics history','30 days','12 months']].map(function(r){return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>'}).join('')+'</tbody></table></div>'+
      '<p class="lead" style="margin-top:14px;font-size:14px">Plans live in the core as limits and features. The payment provider sits behind an adapter, since Stripe doesn\'t support Moroccan accounts.</p>';
    return h;
  }
  if(sec==='privacy'){
    h+='<div class="mh"><h3>Data access</h3><span>What platform admins can see</span></div>';
    h+='<div class="notice info">Platform admins see merchant totals only: members, visits, plan, and status. Customer names and phone numbers stay inside each merchant.</div>';
    h+='<div class="tw"><table><tbody><tr><td>Merchant totals and plans</td><td class="yes">Visible</td></tr><tr><td>Customer names and phone numbers</td><td class="no">Hidden</td></tr><tr><td>Individual transactions</td><td class="no">Hidden</td></tr><tr><td>Support access to a merchant</td><td>Only with the owner\'s approval, and logged</td></tr></tbody></table></div>';
    return h;
  }
}
function renderEvents(isNew){
  $('#evbody').innerHTML=S.events.length?S.events.slice(0,12).map(function(e,i){
    return '<tr class="'+(isNew&&i===0?'new':'')+'"><td>'+hm(e.time)+'</td><td class="en">'+e.name+'</td><td>'+esc(S.tenants[e.tenant]?S.tenants[e.tenant].name:'Platform')+'</td><td>'+esc(e.card)+'</td><td>'+esc(e.details)+'</td><td class="'+(e.wallet?'ws':'')+'">'+(e.wallet?'Queued for Wallet adapter':'-')+'</td></tr>'}).join(''):
    '<tr><td colspan="6" style="color:var(--sub)">Actions in the demo appear here as events.</td></tr>';
}
function renderAll(){renderGuide();renderBar();renderPhone();renderDash();renderEvents(false)}

/* ---------- actions ---------- */
function find(code){
  code=(code||'').trim().toUpperCase();
  var c=S.customers.filter(function(x){return x.code===code})[0];
  S.found=null;
  if(!code){S.notice={k:'info',m:'Enter or scan a member code.'}}
  else if(!c){S.notice={k:'bad',m:'No member with code '+code+'.'}}
  else if(c.t!==S.tenant){
    S.notice={k:'bad',m:'No member with code '+code+' at '+ten().name+'. That card belongs to another merchant, so the database never returns it here.'};
    emit('access.denied',S.tenant,code,'Cross-merchant lookup blocked by row-level security');mark('iso');
  }else{S.found=c.id;S.notice=null}
  renderDash();
}
function earn(c,label,stampsAdd,pointsAdd){
  var m=ten(),before=hasReward(c);
  c.stamps+=stampsAdd;c.points+=pointsAdd;c.visits++;S.week[S.tenant][6]++;
  S.tx.push({t:S.tenant,time:Date.now(),cust:c.name,what:label,by:'Hind (cashier)'});
  emit(stampsAdd?'card.stamped':'card.points_earned',S.tenant,c.code,label);
  if(!before&&hasReward(c))emit('reward.unlocked',S.tenant,c.code,m.reward);
  mark('earn');S.notice={k:'ok',m:label+' added for '+c.name+'.'};
  renderDash();renderPhone();
  if(isMine(c))toast(hasReward(c)?m.reward+' ✓':label);
}
function isMine(c){var st=S.me[c.t];return st&&st.cid===c.id&&S.tenant===c.t}

document.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;var d=b.dataset;
  if(d.page){showPage(d.page);return}
  if(b.id==='reset'){S=fresh();renderAll();return}
  if(d.tenant){if(S.role==='super')return;S.tenant=d.tenant;S.found=null;S.notice=null;S.sheet=null;renderAll();return}
  if(d.role){S.role=d.role;S.found=null;S.notice=null;renderAll();return}
  if(d.lang){S.lang=d.lang;renderPhone();return}
  if(b.id==='pscan'){S.me[S.tenant]={step:'join'};renderPhone();return}
  if(b.id==='pjoin'){
    var nm=$('#jname').value.trim(),ph=$('#jphone').value.replace(/\D/g,'');
    if(!nm){$('#jname').focus();return}
    var m=ten(),code=m.prefix+'-'+String(1000+Math.floor(Math.random()*9000));
    var c={id:'c'+Date.now(),t:S.tenant,name:nm,phone:'+212 '+(ph?ph.slice(0,1)+'•• ••• '+ph.slice(-3):'•••'),code:code,stamps:0,points:0,visits:0,joined:Date.now()};
    S.customers.push(c);S.me[S.tenant]={step:'card',cid:c.id};
    emit('card.created',S.tenant,code,'Joined via table QR, '+({fr:'French',ar:'Arabic',en:'English'})[S.lang]+' page');
    mark('join');renderPhone();renderDash();return}
  if(d.wallet){S.sheet=d.wallet;renderSheet();return}
  if(b.id==='sheetclose'){S.sheet=null;renderSheet();return}
  if(d.sec){S.sec[S.role]=d.sec;renderDash();return}
  if(d.code){find(d.code);return}
  if(b.id==='find'){find($('#codein').value);return}
  if(b.id==='scanphone'){var st=S.me[S.tenant];if(!st||st.step!=='card'){S.found=null;S.notice={k:'info',m:'Join from the phone first, then scan its member code.'};renderDash();return}
    find(S.customers.filter(function(x){return x.id===st.cid})[0].code);return}
  if(b.id==='stamp'){var c1=S.customers.filter(function(x){return x.id===S.found})[0];earn(c1,'1 stamp',1,0);return}
  if(b.id==='purchase'){var c2=S.customers.filter(function(x){return x.id===S.found})[0],amt=parseFloat(($('#amount').value||'').replace(',','.'));
    if(!(amt>0)){$('#amount').focus();return}var pts=Math.floor(amt/ten().rate);earn(c2,'Purchase '+amt+' MAD, +'+pts+' points',0,pts);return}
  if(b.id==='redeem'){var c3=S.customers.filter(function(x){return x.id===S.found})[0],m3=ten();if(!hasReward(c3))return;
    if(m3.model==='stamps')c3.stamps-=m3.goal;else c3.points-=m3.pgoal;S.redeemed[S.tenant]++;
    S.tx.push({t:S.tenant,time:Date.now(),cust:c3.name,what:'Redeemed '+m3.reward,by:'Hind (cashier)'});
    emit('reward.redeemed',S.tenant,c3.code,m3.reward);mark('redeem');S.notice={k:'ok',m:m3.reward+' redeemed for '+c3.name+'.'};
    renderDash();renderPhone();if(isMine(c3))toast(m3.reward);return}
  if(b.id==='psave'){var m4=ten();m4.model=$('#pmodel').value;
    if($('#pgoal'))m4.goal=Math.max(3,Math.min(12,parseInt($('#pgoal').value,10)||8));
    if($('#prate'))m4.rate=Math.max(1,parseInt($('#prate').value,10)||10);
    if($('#ppgoal'))m4.pgoal=Math.max(10,parseInt($('#ppgoal').value,10)||100);
    m4.reward=$('#preward').value.trim()||m4.reward;
    emit('program.updated',S.tenant,'all cards',(m4.model==='stamps'?m4.goal+' stamps':'1 pt / '+m4.rate+' MAD, '+m4.pgoal+' pts')+' for '+m4.reward);
    S.events[0].wallet=true;renderEvents(true);renderDash();renderPhone();return}
  if(b.id==='opub'){var t=$('#otitle').value.trim(),bd=$('#obody').value.trim();if(!t){$('#otitle').focus();return}
    ten().offers.unshift({t:t,b:bd});emit('offer.published',S.tenant,'all cards',t);mark('offer');renderDash();renderPhone();return}
  if(d.unoffer!=null){var o=ten().offers.splice(+d.unoffer,1)[0];emit('offer.removed',S.tenant,'all cards',o.t);S.events[0].wallet=true;renderEvents(true);renderDash();renderPhone();return}
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.id==='pmodel'){ten().model=t.value;renderDash();}
  if(t.dataset&&t.dataset.plan){var m=S.tenants[t.dataset.plan];m.plan=t.value;emit('subscription.changed',m.id,'-','Plan set to '+t.value)}
});
document.addEventListener('keydown',function(e){
  if(e.key!=='Enter')return;
  if(e.target.id==='codein'){e.preventDefault();find(e.target.value)}
  if(e.target.id==='amount'){e.preventDefault();$('#purchase').click()}
});

function showPage(p){
  ['demo','arch','plan'].forEach(function(id){$('#'+id).hidden=id!==p;document.querySelector('[data-page="'+id+'"]').setAttribute('aria-selected',String(id===p))});
  try{history.replaceState(null,'','#'+p)}catch(err){}
  window.scrollTo(0,0);
}
document.querySelector('.tabs').addEventListener('keydown',function(e){
  if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
  var tabs=[].slice.call(this.querySelectorAll('[role=tab]')),i=tabs.indexOf(document.activeElement);if(i<0)return;
  var n=tabs[(i+(e.key==='ArrowRight'?1:tabs.length-1))%tabs.length];n.focus();n.click();
});
function tick(){var d=new Date();$('#pclock').textContent=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')}
S=fresh();renderAll();tick();setInterval(tick,30000);
var h=(location.hash||'').slice(1);if(h==='arch'||h==='plan')showPage(h);
})();
