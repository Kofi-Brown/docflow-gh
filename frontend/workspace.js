import { supabase } from "./supabase-client.js";

const $ = (id) => document.getElementById(id);
const page = document.body.dataset.page;
let user, business, customers = [], documents = [];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = (v) => new Intl.NumberFormat("en-GH",{style:"currency",currency:business?.currency||"GHS"}).format(Number(v||0));
const date = (v) => v ? new Date(v+"T00:00:00").toLocaleDateString("en-GH",{day:"numeric",month:"short",year:"numeric"}) : "—";
function notify(msg,bad=false){$("notice").textContent=msg;$("notice").className="notice visible "+(bad?"error":"");}
function empty(title,copy){return '<div class="empty-state"><span>✦</span><h3>'+esc(title)+'</h3><p>'+esc(copy)+'</p></div>';}
function docNumber(type){
 const prefix={invoice:"INV",quotation:"QUO",receipt:"RCT"}[type]||"DOC";
 const year=new Date().getFullYear();
 const pattern=new RegExp("^"+prefix+"-"+year+"-(\\d+)$");
 const highest=documents.filter(d=>d.document_type===type).reduce((max,d)=>{const match=String(d.document_number||"").match(pattern);return match?Math.max(max,Number(match[1])):max;},0);
 return prefix+"-"+year+"-"+String(highest+1).padStart(4,"0");
}
function customerOptions(selected=""){
 return '<option value="">Walk-in customer / none</option>'+customers.map(c=>'<option value="'+c.id+'" '+(c.id===selected?"selected":"")+'>'+esc(c.name)+'</option>').join("");
}
function documentRows(rows=documents){
 if(!rows.length)return '<tr><td colspan="7">'+empty("No documents yet","Create your first invoice, quotation or receipt.")+'</td></tr>';
 return rows.map(d=>'<tr><td><strong>'+esc(d.document_number)+'</strong></td><td><span class="type-chip">'+esc(d.document_type)+'</span></td><td>'+esc(customers.find(c=>c.id===d.customer_id)?.name||"Walk-in")+'</td><td>'+date(d.issue_date)+'</td><td><strong>'+money(d.total)+'</strong></td><td><select class="status-select" data-status="'+d.id+'">'+["draft","sent","paid","overdue","cancelled"].map(s=>'<option '+(d.status===s?"selected":"")+'>'+s+'</option>').join("")+'</select></td><td><div class="row-actions"><button class="mini-action" data-edit-doc="'+d.id+'">Edit</button><button class="mini-action" data-pdf="'+d.id+'">PDF ↓</button><button class="mini-action danger" data-delete-doc="'+d.id+'">Delete</button></div></td></tr>').join("");
}
function renderDashboard(){
 const total=documents.reduce((s,d)=>s+Number(d.total||0),0);
 const paid=documents.filter(d=>d.status==="paid").reduce((s,d)=>s+Number(d.total||0),0);
 const outstanding=documents.filter(d=>["draft","sent","overdue"].includes(d.status)).reduce((s,d)=>s+Number(d.total||0),0);
 const recent=documents.slice(0,5);
 $("pageContent").innerHTML=`
 <div class="metric-grid">
  <article class="metric-card"><div class="metric-label">Total documents <span>▤</span></div><strong>${documents.length}</strong><small>All saved documents</small></article>
  <article class="metric-card"><div class="metric-label">Customers <span>♙</span></div><strong>${customers.length}</strong><small>In your customer list</small></article>
  <article class="metric-card"><div class="metric-label">Paid value <span>₵</span></div><strong>${money(paid)}</strong><small>Documents marked as paid</small></article>
  <article class="metric-card"><div class="metric-label">Outstanding <span>◷</span></div><strong>${money(outstanding)}</strong><small>Draft, sent and overdue</small></article>
 </div>
 <div class="dashboard-columns">
  <section class="content-card"><div class="card-heading"><div><h2>Recent documents</h2><p>Your latest business paperwork</p></div><a href="documents.html" class="inline-link">View all →</a></div>
  <div class="table-scroll"><table><thead><tr><th>Document</th><th>Client</th><th>Date</th><th>Total</th><th>Status</th></tr></thead><tbody>${recent.length?recent.map(d=>'<tr><td><strong>'+esc(d.document_number)+'</strong><small class="sub-cell">'+esc(d.document_type)+'</small></td><td>'+esc(customers.find(c=>c.id===d.customer_id)?.name||"Walk-in")+'</td><td>'+date(d.issue_date)+'</td><td>'+money(d.total)+'</td><td><span class="status-tag '+esc(d.status)+'">'+esc(d.status)+'</span></td></tr>').join(""):'<tr><td colspan="5">'+empty("Your workspace is ready","Your recent documents will appear here.")+'</td></tr>'}</tbody></table></div></section>
  <section class="content-card quick-card"><div class="card-heading"><div><h2>Quick actions</h2><p>Keep business moving</p></div></div>
  <a class="quick-link" href="documents.html#new"><span>＋</span><div><strong>Create a document</strong><small>Invoice, quotation or receipt</small></div><b>→</b></a>
  <a class="quick-link" href="customers.html#new"><span>♙</span><div><strong>Add a customer</strong><small>Save a new client contact</small></div><b>→</b></a>
  <a class="quick-link" href="settings.html"><span>⚙</span><div><strong>Business profile</strong><small>Update your details and branding</small></div><b>→</b></a>
  </section>
 </div>
 <section class="content-card welcome-business"><div><span class="eyebrow">YOUR BUSINESS</span><h2>${esc(business.business_name)}</h2><p>${esc(business.email||"Add a business email in settings")} · ${esc(business.phone||"Add a phone number in settings")}</p></div><a href="settings.html" class="btn btn-ghost">Edit business profile</a></section>`;
}
function renderDocuments(){
 $("pageActions").innerHTML='<a class="btn btn-primary" href="#new">＋ New document</a>';
 $("pageContent").innerHTML=`
 <section class="content-card" id="new"><div class="card-heading"><div><h2>Create a document</h2><p>Build a clean, professional document for your customer.</p></div><span class="secure-badge">Saved privately</span></div>
 <form id="createDocForm" class="modern-form"><input id="editDocId" type="hidden">
  <div class="form-grid three"><label>Document type<select id="newType"><option value="invoice">Invoice</option><option value="quotation">Quotation</option><option value="receipt">Receipt</option></select></label><label>Document number<input id="newNumber" required></label><label>Customer<select id="newCustomer">${customerOptions()}</select></label>
  <label>Issue date<input id="newIssue" type="date" required value="${new Date().toISOString().slice(0,10)}"></label><label>Due date<input id="newDue" type="date"></label><label>Currency<input value="${esc(business.currency||"GHS")}" disabled></label>
  <div class="span-two line-items-block"><div class="line-items-heading"><strong>Line items</strong><button type="button" class="mini-action" id="addLineItem">＋ Add item</button></div><div id="lineItems"><div class="line-item-row"><label>Description<input data-item-description required placeholder="e.g. Website design and development"></label><label>Qty<input data-item-quantity type="number" min="0.001" step="0.001" value="1" required></label><label>Unit price<input data-item-price type="number" min="0" step="0.01" value="0.00" required></label><button type="button" class="remove-line" data-remove-line aria-label="Remove line">×</button></div></div></div>
  <label class="span-two">Notes<textarea id="newNotes" rows="2" placeholder="Payment terms, delivery details or a thank-you note"></textarea></label></div>
  <div class="form-total"><span>Document subtotal</span><strong id="liveTotal">${money(0)}</strong></div><div class="form-footer"><span>Tax is currently set to 0.00. You can add tax handling in a later billing update.</span><button class="btn btn-primary" type="submit">Save document →</button></div>
 </form></section>
 <section class="content-card section-gap"><div class="card-heading"><div><h2>All documents</h2><p>Search and manage your invoices, quotations and receipts.</p></div><input id="docSearch" class="search-input" placeholder="Search documents…"></div>
 <div class="table-scroll"><table><thead><tr><th>Number</th><th>Type</th><th>Customer</th><th>Issue date</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody id="docsTable">${documentRows()}</tbody></table></div></section>`;
 $("newType").addEventListener("change",()=>{$("newNumber").value=docNumber($("newType").value);});
 $("newNumber").value=docNumber("invoice");
 const updateTotal=()=>{$("liveTotal").textContent=money(readLineItems().reduce((sum,item)=>sum+item.line_total,0));};
 $("lineItems").addEventListener("input",updateTotal);
 $("lineItems").addEventListener("click",e=>{if(e.target.closest("[data-remove-line]")){if($("lineItems").children.length===1)return notify("Keep at least one line item.",true);e.target.closest(".line-item-row").remove();updateTotal();}});
 $("addLineItem").addEventListener("click",()=>{addLineItemRow();updateTotal();});
 $("createDocForm").addEventListener("submit",createDocument);
 $("docSearch").addEventListener("input",e=>{const q=e.target.value.toLowerCase();$("docsTable").innerHTML=documentRows(documents.filter(d=>(d.document_number+" "+d.document_type+" "+(customers.find(c=>c.id===d.customer_id)?.name||"")).toLowerCase().includes(q)));});
 $("docsTable").addEventListener("click",documentActions);
 $("docsTable").addEventListener("change",documentActions);
}
function addLineItemRow(item={}){
 const row=document.createElement("div");row.className="line-item-row";
 row.innerHTML='<label>Description<input data-item-description required placeholder="Item or service" value="'+esc(item.description||"")+'"></label><label>Qty<input data-item-quantity type="number" min="0.001" step="0.001" value="'+esc(item.quantity??1)+'" required></label><label>Unit price<input data-item-price type="number" min="0" step="0.01" value="'+esc(item.unit_price??"0.00")+'" required></label><button type="button" class="remove-line" data-remove-line aria-label="Remove line">×</button>';
 $("lineItems").appendChild(row);
}
function readLineItems(){
 return [...$("lineItems").querySelectorAll(".line-item-row")].map(row=>{
  const description=row.querySelector("[data-item-description]").value.trim();
  const quantity=Number(row.querySelector("[data-item-quantity]").value);
  const unit_price=Number(row.querySelector("[data-item-price]").value);
  return {description,quantity,unit_price,line_total:Math.round(quantity*unit_price*100)/100};
 }).filter(item=>item.description&&item.quantity>0&&item.unit_price>=0);
}
async function createDocument(e){
 e.preventDefault();
 const type=$("newType").value,lineItems=readLineItems();
 if(!lineItems.length)return notify("Add at least one valid line item.",true);
 const subtotal=Math.round(lineItems.reduce((sum,item)=>sum+item.line_total,0)*100)/100;
 const editingId=$("editDocId").value;
 const payload={owner_id:user.id,business_id:business.id,customer_id:$("newCustomer").value||null,document_type:type,document_number:$("newNumber").value.trim(),issue_date:$("newIssue").value,due_date:$("newDue").value||null,subtotal,tax:0,total:subtotal,notes:$("newNotes").value.trim()||null,pdf_path:null};
 if(editingId){
  const {data:oldItems,error:readError}=await supabase.from("document_items").select("id").eq("document_id",editingId);
  if(readError)return notify(readError.message,true);
  const {error}=await supabase.from("documents").update({...payload,status:type==="receipt"?"paid":"draft"}).eq("id",editingId);
  if(error)return notify(error.message,true);
  const {error:insertError}=await supabase.from("document_items").insert(lineItems.map(item=>({...item,owner_id:user.id,document_id:editingId})));
  if(insertError)return notify("Document details were saved, but the new line items could not be added: "+insertError.message,true);
  if(oldItems?.length){const {error:deleteError}=await supabase.from("document_items").delete().in("id",oldItems.map(item=>item.id));if(deleteError)return notify("New items were saved, but old items could not be cleared. Please contact support before generating the PDF.",true);}
 }else{
  if(type==="receipt")payload.status="paid";
  const {data:doc,error}=await supabase.from("documents").insert(payload).select().single();
  if(error)return notify(error.message,true);
  const {error:itemError}=await supabase.from("document_items").insert(lineItems.map(item=>({...item,owner_id:user.id,document_id:doc.id})));
  if(itemError){await supabase.from("documents").delete().eq("id",doc.id);return notify(itemError.message,true);}
 }
 notify(editingId?"Document updated. Generate a fresh PDF to reflect your changes.":"Document saved. You can now generate its PDF.");
 $("createDocForm").reset();$("editDocId").value="";$("lineItems").innerHTML="";addLineItemRow();$("newIssue").value=new Date().toISOString().slice(0,10);$("newNumber").value=docNumber("invoice");$("createDocForm").querySelector('button[type="submit"]').textContent="Save document →";
 await refresh();
 renderDocuments();
}
async function documentActions(e){
 const edit=e.target.closest("[data-edit-doc]");
 if(edit){
  const doc=documents.find(d=>d.id===edit.dataset.editDoc);if(!doc)return;
  const {data:items,error}=await supabase.from("document_items").select("*").eq("document_id",doc.id).order("created_at",{ascending:true});
  if(error)return notify(error.message,true);
  $("editDocId").value=doc.id;$("newType").value=doc.document_type;$("newNumber").value=doc.document_number;$("newCustomer").value=doc.customer_id||"";$("newIssue").value=doc.issue_date;$("newDue").value=doc.due_date||"";$("newNotes").value=doc.notes||"";$("lineItems").innerHTML="";(items||[]).forEach(item=>addLineItemRow(item));if(!items?.length)addLineItemRow();$("liveTotal").textContent=money((items||[]).reduce((sum,item)=>sum+Number(item.line_total||Number(item.quantity)*Number(item.unit_price)),0));
  $("createDocForm").querySelector('button[type="submit"]').textContent="Update document →";location.hash="new";$("newNumber").focus();notify("Editing "+doc.document_number+". Saving changes will clear its old PDF so you can generate an updated copy.");return;
 }
 const pdf=e.target.closest("[data-pdf]");
 if(pdf){pdf.disabled=true;try{await generatePdf(pdf.dataset.pdf);}catch(err){notify(err.message,true);pdf.disabled=false;}return;}
 const del=e.target.closest("[data-delete-doc]");
 if(del){if(!confirm("Delete this document and its line items? This cannot be undone."))return;const {error}=await supabase.from("documents").delete().eq("id",del.dataset.deleteDoc);if(error)return notify(error.message,true);notify("Document deleted.");await refresh();renderDocuments();return;}
 const status=e.target.closest("[data-status]");
 if(status){const {error}=await supabase.from("documents").update({status:status.value}).eq("id",status.dataset.status);if(error){notify(error.message,true);return;}notify("Document status updated.");await refresh();}
}
async function generatePdf(id){
 notify("Preparing your PDF…");
 const {data,error}=await supabase.functions.invoke("generate-document-pdf",{body:{documentId:id}});
 if(error)throw error;if(data?.error)throw new Error(data.error);if(!data?.signedUrl)throw new Error("The PDF service did not return a secure download link.");
 const a=document.createElement("a");a.href=data.signedUrl;a.download=data.filename||"docflow-document.pdf";a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove();notify("Your PDF is ready. A private copy is stored in your workspace.");await refresh();
}
function renderCustomers(){
 $("pageActions").innerHTML='<a class="btn btn-primary" href="#new">＋ Add customer</a>';
 $("pageContent").innerHTML=`
 <div class="metric-grid two"><article class="metric-card"><div class="metric-label">Total customers <span>♙</span></div><strong>${customers.length}</strong><small>Saved in your business workspace</small></article><article class="metric-card"><div class="metric-label">With email addresses <span>✉</span></div><strong>${customers.filter(c=>c.email).length}</strong><small>Ready for future email sharing</small></article></div>
 <section class="content-card" id="new"><div class="card-heading"><div><h2 id="customerFormTitle">Add a customer</h2><p>Store client details for faster document creation.</p></div></div>
 <form id="customerForm" class="modern-form"><input id="editCustomerId" type="hidden"><div class="form-grid two"><label>Customer or company name<input id="customerName" required placeholder="e.g. Ama Mensah"></label><label>Email address<input id="customerEmail" type="email" placeholder="client@example.com"></label><label>Phone number<input id="customerPhone" placeholder="+233…"></label><label>Address<input id="customerAddress" placeholder="Accra, Ghana"></label></div><div class="form-footer"><span>Customer records are private to your account.</span><div><button type="button" id="cancelCustomerEdit" class="btn btn-ghost" hidden>Cancel</button> <button class="btn btn-primary">Save customer</button></div></div></form></section>
 <section class="content-card section-gap"><div class="card-heading"><div><h2>Your customers</h2><p>Update contact details or remove a customer.</p></div><input id="customerSearch" class="search-input" placeholder="Search customers…"></div><div class="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Address</th><th>Added</th><th>Actions</th></tr></thead><tbody id="customersTable">${customerRows()}</tbody></table></div></section>`;
 $("customerForm").addEventListener("submit",saveCustomer);
 $("cancelCustomerEdit").addEventListener("click",resetCustomerForm);
 $("customersTable").addEventListener("click",customerActions);
 $("customerSearch").addEventListener("input",e=>{const q=e.target.value.toLowerCase();$("customersTable").innerHTML=customerRows(customers.filter(c=>(c.name+" "+(c.email||"")+" "+(c.phone||"")).toLowerCase().includes(q)));});
}
function customerRows(rows=customers){return rows.length?rows.map(c=>'<tr><td><strong>'+esc(c.name)+'</strong></td><td>'+esc(c.email||"—")+'</td><td>'+esc(c.phone||"—")+'</td><td>'+esc(c.address||"—")+'</td><td>'+date(c.created_at?.slice(0,10))+'</td><td><div class="row-actions"><button class="mini-action" data-edit-customer="'+c.id+'">Edit</button><button class="mini-action danger" data-delete-customer="'+c.id+'">Delete</button></div></td></tr>').join(""):'<tr><td colspan="6">'+empty("No customers added","Add your first customer using the form above.")+'</td></tr>';}
async function saveCustomer(e){
 e.preventDefault();const id=$("editCustomerId").value;
 const payload={owner_id:user.id,business_id:business.id,name:$("customerName").value.trim(),email:$("customerEmail").value.trim()||null,phone:$("customerPhone").value.trim()||null,address:$("customerAddress").value.trim()||null};
 const q=id?supabase.from("customers").update(payload).eq("id",id):supabase.from("customers").insert(payload);
 const {error}=await q;if(error)return notify(error.message,true);notify(id?"Customer updated.":"Customer added.");await refresh();renderCustomers();
}
function resetCustomerForm(){$("customerForm").reset();$("editCustomerId").value="";$("customerFormTitle").textContent="Add a customer";$("cancelCustomerEdit").hidden=true;}
async function customerActions(e){
 const edit=e.target.closest("[data-edit-customer]");if(edit){const c=customers.find(x=>x.id===edit.dataset.editCustomer);if(!c)return;$("editCustomerId").value=c.id;$("customerName").value=c.name;$("customerEmail").value=c.email||"";$("customerPhone").value=c.phone||"";$("customerAddress").value=c.address||"";$("customerFormTitle").textContent="Edit customer";$("cancelCustomerEdit").hidden=false;location.hash="new";$("customerName").focus();return;}
 const del=e.target.closest("[data-delete-customer]");if(del){if(!confirm("Delete this customer? Existing documents will remain, but the customer link will be cleared."))return;const {error}=await supabase.from("customers").delete().eq("id",del.dataset.deleteCustomer);if(error)return notify(error.message,true);notify("Customer deleted.");await refresh();renderCustomers();}
}
function renderSettings(){
 $("pageContent").innerHTML=`
 <div class="settings-layout"><section class="content-card"><div class="settings-brand"><span class="brand-mark large">D</span><div><h2>${esc(business.business_name)}</h2><p>Your business identity on every document</p></div></div>
 <form id="settingsForm" class="modern-form"><div class="form-grid two"><label>Business name<input id="businessName" required value="${esc(business.business_name)}"></label><label>Business email<input id="businessEmail" type="email" value="${esc(business.email||"")}"></label><label>Phone number<input id="businessPhone" value="${esc(business.phone||"")}" placeholder="+233…"></label><label>Currency<select id="businessCurrency"><option value="GHS">GHS — Ghana cedi</option><option value="USD">USD — US dollar</option><option value="GBP">GBP — British pound</option><option value="EUR">EUR — Euro</option><option value="NGN">NGN — Nigerian naira</option></select></label><label class="span-two">Business address<textarea id="businessAddress" rows="3" placeholder="Street, city, region, Ghana">${esc(business.address||"")}</textarea></label></div><div class="form-footer"><span>Changes will appear on future PDFs.</span><button class="btn btn-primary">Save changes</button></div></form></section>
 <aside class="settings-aside"><section class="content-card"><span class="eyebrow">ACCOUNT</span><h3>Sign-in details</h3><p>${esc(user.email)}</p><a href="auth.html" class="inline-link">Password help →</a></section><section class="content-card"><span class="eyebrow">YOUR DATA</span><h3>Privacy by design</h3><p>Your business records are protected with account-level database policies. Generated PDFs are stored in private storage and shared using temporary links.</p></section><section class="content-card"><span class="eyebrow">CURRENCY</span><h3>Document totals</h3><p>Choose the currency used for new documents. Tax calculations and statutory compliance settings will be added as a separate verified feature.</p></section></aside></div>`;
 $("businessCurrency").value=business.currency||"GHS";
 $("settingsForm").addEventListener("submit",async e=>{e.preventDefault();const payload={business_name:$("businessName").value.trim(),email:$("businessEmail").value.trim()||null,phone:$("businessPhone").value.trim()||null,address:$("businessAddress").value.trim()||null,currency:$("businessCurrency").value};const {error}=await supabase.from("businesses").update(payload).eq("id",business.id);if(error)return notify(error.message,true);notify("Business settings saved.");await refresh();renderSettings();});
}
async function refresh(){
 const [b,c,d]=await Promise.all([supabase.from("businesses").select("*").order("created_at").limit(1).maybeSingle(),supabase.from("customers").select("*").order("created_at",{ascending:false}),supabase.from("documents").select("*").order("created_at",{ascending:false})]);
 if(b.error||c.error||d.error)throw b.error||c.error||d.error;business=b.data;customers=c.data||[];documents=d.data||[];
}
async function start(){
 const {data:{session}}=await supabase.auth.getSession();if(!session){location.replace("auth.html");return;}user=session.user;
 $("userEmail").textContent=user.email||"Account";$("userAvatar").textContent=(user.email||"D").charAt(0).toUpperCase();
 document.querySelector('[data-nav="'+page+'"]')?.classList.add("active");
 $("mobileMenu").addEventListener("click",()=>$("appSidebar").classList.toggle("open"));
 $("signOut").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error)notify(error.message,true);else location.href="auth.html";});
 await refresh();
 if(!business){
  $("pageContent").innerHTML='<section class="content-card first-business"><span class="brand-mark large">D</span><h2>Let’s set up your business</h2><p>Add your business details first. They will appear on invoices, quotations and receipts.</p><form id="firstBusiness" class="modern-form"><div class="form-grid two"><label>Business name<input id="firstName" required placeholder="Your business name"></label><label>Business email<input id="firstEmail" type="email" placeholder="hello@business.com"></label><label>Phone number<input id="firstPhone" placeholder="+233…"></label><label>Address<input id="firstAddress" placeholder="Accra, Ghana"></label></div><button class="btn btn-primary">Create business profile →</button></form></section>';
  $("firstBusiness").addEventListener("submit",async e=>{e.preventDefault();const {error}=await supabase.from("businesses").insert({owner_id:user.id,business_name:$("firstName").value.trim(),email:$("firstEmail").value.trim()||null,phone:$("firstPhone").value.trim()||null,address:$("firstAddress").value.trim()||null});if(error)return notify(error.message,true);await refresh();notify("Business profile created.");location.reload();});
  return;
 }
 if(page==="dashboard")renderDashboard();if(page==="documents")renderDocuments();if(page==="customers")renderCustomers();if(page==="settings")renderSettings();
}
start().catch(e=>notify(e.message||"Unable to load your workspace.",true));
