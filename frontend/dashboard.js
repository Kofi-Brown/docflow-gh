import { supabase } from "./supabase-client.js";
import { buildDocumentPdf } from "./pdf.js";

const $ = (id) => document.getElementById(id);
let user = null;
let business = null;
let customers = [];

function notify(message, bad = false) {
  $("notice").textContent = message;
  $("notice").className = "notice visible " + (bad ? "error" : "");
}
const money = (n) => "GHS " + Number(n || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function load() {
  const [b, c, d] = await Promise.all([
    supabase.from("businesses").select("*").order("created_at").limit(1).maybeSingle(),
    supabase.from("customers").select("*").order("created_at", { ascending: false }),
    supabase.from("documents").select("*").order("created_at", { ascending: false }).limit(50)
  ]);
  if (b.error || c.error || d.error) throw b.error || c.error || d.error;
  business = b.data;
  customers = c.data || [];
  $("businessSetup").hidden = !!business;
  $("appContent").hidden = !business;
  if (!business) return;

  const docs = d.data || [];
  $("docCount").textContent = docs.length;
  $("customerCount").textContent = customers.length;
  $("draftCount").textContent = docs.filter((item) => item.status === "draft").length;
  $("documentCustomer").innerHTML = '<option value="">Walk-in customer / none</option>' +
    customers.map((item) => '<option value="' + item.id + '">' + escapeHtml(item.name) + "</option>").join("");
  $("customerList").innerHTML = customers.length
    ? customers.map((item) => "<li><strong>" + escapeHtml(item.name) + "</strong><span>" + escapeHtml(item.email || item.phone || "") + "</span></li>").join("")
    : "<li>No customers added yet.</li>";
  $("documentsBody").innerHTML = docs.length ? docs.map((doc) => {
    const action = doc.pdf_path
      ? '<button class="btn btn-ghost btn-sm" data-pdf-download="' + doc.id + '">Download PDF</button>'
      : '<button class="btn btn-primary btn-sm" data-pdf-create="' + doc.id + '">Generate PDF</button>';
    return "<tr><td>" + escapeHtml(doc.document_number) + "</td><td>" + escapeHtml(doc.document_type) +
      "</td><td>" + escapeHtml(doc.issue_date) + "</td><td>" + money(doc.total) +
      '</td><td><span class="status">' + escapeHtml(doc.status) + "</span></td><td>" + action + "</td></tr>";
  }).join("") : '<tr><td colspan="6">No documents yet. Create your first one.</td></tr>';
}

async function start() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) { location.replace("auth.html"); return; }
  user = session.user;
  $("userEmail").textContent = user.email || "Signed in";
  $("greeting").textContent = "Welcome" + (user.user_metadata?.full_name ? ", " + user.user_metadata.full_name.split(" ")[0] : "");
  await load();
}

async function generatePdf(documentId) {
  notify("Preparing your PDF…");
  const [docResult, businessResult, itemsResult] = await Promise.all([
    supabase.from("documents").select("*").eq("id", documentId).single(),
    supabase.from("businesses").select("*").eq("owner_id", user.id).single(),
    supabase.from("document_items").select("*").eq("document_id", documentId).order("created_at")
  ]);
  if (docResult.error || businessResult.error || itemsResult.error) throw docResult.error || businessResult.error || itemsResult.error;
  const doc = docResult.data;
  if (doc.owner_id !== user.id) throw new Error("You do not have access to this document.");
  let customer = null;
  if (doc.customer_id) {
    const result = await supabase.from("customers").select("*").eq("id", doc.customer_id).single();
    if (result.error) throw result.error;
    customer = result.data;
  }
  const bytes = await buildDocumentPdf({ document: doc, business: businessResult.data, customer, items: itemsResult.data || [] });
  const path = user.id + "/documents/" + doc.id + ".pdf";
  const { error: uploadError } = await supabase.storage.from("docflow-documents").upload(path, new Blob([bytes], { type: "application/pdf" }), {
    contentType: "application/pdf", upsert: true, cacheControl: "3600"
  });
  if (uploadError) throw uploadError;
  const { error: updateError } = await supabase.from("documents").update({ pdf_path: path }).eq("id", doc.id);
  if (updateError) throw updateError;
  notify("PDF generated and saved securely. Use Download PDF to open it.");
  await load();
}

async function downloadPdf(documentId) {
  const { data: doc, error } = await supabase.from("documents").select("pdf_path,document_number").eq("id", documentId).single();
  if (error) throw error;
  if (!doc.pdf_path) return generatePdf(documentId);
  const { data, error: urlError } = await supabase.storage.from("docflow-documents").createSignedUrl(doc.pdf_path, 60, { download: doc.document_number + ".pdf" });
  if (urlError) throw urlError;
  const link = document.createElement("a");
  link.href = data.signedUrl;
  link.target = "_blank";
  link.rel = "noopener";
  link.click();
  notify("Your private download link is ready (valid for 60 seconds).");
}

$("businessForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const { error } = await supabase.from("businesses").insert({
      owner_id: user.id, business_name: $("businessName").value.trim(),
      email: $("businessEmail").value.trim() || null, phone: $("businessPhone").value.trim() || null
    }).select().single();
    if (error) throw error;
    notify("Business profile saved.");
    await load();
  } catch (error) { notify(error.message, true); }
});

$("customerForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const { error } = await supabase.from("customers").insert({
      owner_id: user.id, business_id: business.id, name: $("customerName").value.trim(),
      email: $("customerEmail").value.trim() || null, phone: $("customerPhone").value.trim() || null,
      address: $("customerAddress").value.trim() || null
    });
    if (error) throw error;
    event.target.reset();
    notify("Customer saved.");
    await load();
  } catch (error) { notify(error.message, true); }
});

$("documentForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const quantity = Number($("quantity").value);
  const unit = Number($("unitPrice").value);
  if (!(quantity > 0) || unit < 0) return notify("Enter a valid quantity and unit price.", true);
  const subtotal = Math.round(quantity * unit * 100) / 100;
  const payload = {
    owner_id: user.id, business_id: business.id, customer_id: $("documentCustomer").value || null,
    document_type: $("documentType").value, document_number: $("documentNumber").value.trim(),
    subtotal, tax: 0, total: subtotal, notes: $("documentNotes").value.trim() || null
  };
  try {
    const { data: doc, error } = await supabase.from("documents").insert(payload).select().single();
    if (error) throw error;
    const { error: itemError } = await supabase.from("document_items").insert({
      owner_id: user.id, document_id: doc.id, description: $("itemDescription").value.trim(), quantity, unit_price: unit
    });
    if (itemError) {
      await supabase.from("documents").delete().eq("id", doc.id);
      throw itemError;
    }
    event.target.reset();
    $("quantity").value = 1;
    $("unitPrice").value = "0.00";
    notify("Document saved. Generate its PDF from the Recent documents list.");
    await load();
  } catch (error) { notify(error.message, true); }
});

$("documentsBody").addEventListener("click", async (event) => {
  const createButton = event.target.closest("[data-pdf-create]");
  const downloadButton = event.target.closest("[data-pdf-download]");
  try {
    if (createButton) {
      createButton.disabled = true;
      await generatePdf(createButton.dataset.pdfCreate);
    } else if (downloadButton) {
      downloadButton.disabled = true;
      await downloadPdf(downloadButton.dataset.pdfDownload);
    }
  } catch (error) {
    notify(error.message || "PDF action failed.", true);
    if (createButton) createButton.disabled = false;
    if (downloadButton) downloadButton.disabled = false;
  }
});

$("refreshData").addEventListener("click", () => load().then(() => notify("Workspace refreshed.")).catch((error) => notify(error.message, true)));
$("signOut").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) notify(error.message, true);
  else location.href = "auth.html";
});
start().catch((error) => notify(error.message, true));
