const test = require("node:test");
const assert = require("node:assert/strict");
const { scope } = require("../app/intent");

const reads = (text, kind) => scope(text).allows(kind);

test("no request means nothing to go by, not permission", () => {
  for (const text of ["", "   ", null, undefined, 5]) assert.equal(scope(text), null);
});

test("editing a draft never allows sending", () => {
  for (const text of [
    "is draft mein ye line change karo",
    "इस ड्राफ्ट में ये लाइन बदलो",
    "Change the subject line",
    "draft mein Riya ka naam theek karo",
    "is mail ka tone thoda polite kar do",
    "spelling check karo",
  ])
    assert.equal(reads(text, "send"), "no", text);
});

test("asking to send allows sending, in English, Hinglish and Hindi", () => {
  for (const text of [
    "send it",
    "Riya ko mail bhej do",
    "bhej na yaar",
    "bhejo",
    "भेज दो",
    "ईमेल भेजो",
    "reply kar do",
    "mail kar do Rahul ko",
    "forward this to the team",
    "WhatsApp kar do mummy ko",
    "जवाब दे दो",
  ])
    assert.equal(reads(text, "send"), "yes", text);
});

test("saying not to send refuses it, before or after the verb", () => {
  for (const text of [
    "mat bhejna",
    "bhejna mat",
    "abhi mat bhejo",
    "send mat karna",
    "send nahi karna",
    "don't send it yet",
    "do not send",
    "write it without sending",
    "मत भेजना",
    "भेजना नहीं है",
  ])
    assert.equal(reads(text, "send"), "refused", text);
});

test("each kind of lasting action needs its own words", () => {
  assert.equal(reads("Amazon pe ye kharid lo", "pay"), "yes");
  assert.equal(reads("पेमेंट कर दो", "pay"), "yes");
  assert.equal(reads("pement kar do", "pay"), "yes");
  assert.equal(reads("price check karo", "pay"), "no");
  assert.equal(reads("purane mails hata do", "delete"), "yes");
  assert.equal(reads("इसे हटा दो", "delete"), "yes");
  assert.equal(reads("mails dikhao", "delete"), "no");
  assert.equal(reads("isko delete mat karna", "delete"), "refused");
  assert.equal(reads("अनुमति दो", "grant"), "yes");
  assert.equal(reads("allow camera", "grant"), "yes");
  assert.equal(reads("rm -rf build chalao", "run"), "yes");
  // Sending is not deleting, paying or uploading.
  for (const kind of ["pay", "delete", "upload", "grant"])
    assert.equal(reads("Riya ko mail bhej do", kind), "no", kind);
});

test("sending a file allows the upload it needs", () => {
  assert.equal(reads("ye PDF Riya ko bhej do", "upload"), "yes");
  assert.equal(reads("screenshot mail kar do", "upload"), "yes");
  assert.equal(reads("file attach karo", "upload"), "yes");
  assert.equal(reads("Riya ko mail bhej do", "upload"), "no");
  assert.equal(reads("PDF bhejo par upload mat karna", "upload"), "refused");
});

test("the last thing said wins, and a comma ends a “no”", () => {
  assert.equal(reads("draft likho, mat bhejna. nahi nahi, bhej do", "send"), "yes");
  assert.equal(reads("मत भेजना, अच्छा भेज दो", "send"), "yes");
  assert.equal(reads("bhej do... nahi ruko, mat bhejna", "send"), "refused");
  assert.equal(reads("send it. actually, don't send it", "send"), "refused");
  assert.equal(reads("don't send it yet. ok now send it", "send"), "yes");
});

test("Bengali and Banglish requests allow, refuse, and block safely", () => {
  for (const text of [
    "ei draft e line ta change koro",
    "এই ড্রাফটের লাইনটা বদলে দাও",
    "copy the file path",
    "kindly open settings",
  ]) {
    assert.equal(reads(text, "send"), "no", text);
    assert.equal(reads(text, "pay"), "no", text);
  }

  for (const text of [
    "Riya ke mail pathiye dao",
    "Riya ke mail kore dao",
    "pathao",
    "uttor dao",
    "পাঠিয়ে দাও",
    "রিয়াকে ইমেল পাঠাও",
    "উত্তর দিন",
    "জমা দিন",
  ])
    assert.equal(reads(text, "send"), "yes", text);

  for (const text of [
    "pathio na",
    "ekhon pathabe na",
    "Riya ke mail pathio na",
    "Riya ke mail korbe na",
    "Riya ke mail kore dio na",
    "send koro na",
    "send korona",
    "na pathiye save koro",
    "পাঠিও না",
    "এখন পাঠাবেন না",
    "পাঠিয়ে দিও না",
    "না পাঠিয়ে সেভ করো",
  ])
    assert.equal(reads(text, "send"), "refused", text);

  assert.equal(reads("Amazon theke eta kine nao", "pay"), "yes");
  assert.equal(reads("পেমেন্ট করে দাও", "pay"), "yes");
  assert.equal(reads("eta kino na", "pay"), "refused");
  assert.equal(reads("taka dibe na", "pay"), "refused");
  assert.equal(reads("এটা কিনো না", "pay"), "refused");
  assert.equal(reads("daam ta dekho", "pay"), "no");

  assert.equal(reads("purono mail gulo delete kore dao", "delete"), "yes");
  assert.equal(reads("eta muche felo", "delete"), "yes");
  assert.equal(reads("এই ফাইলটা মুছে ফেলো", "delete"), "yes");
  assert.equal(reads("ট্র্যাশ খালি করো", "delete"), "yes");
  assert.equal(reads("eta delete koro na", "delete"), "refused");
  assert.equal(reads("muche felo na", "delete"), "refused");
  assert.equal(reads("ডিলিট করো না", "delete"), "refused");
  assert.equal(reads("mail gulo dekhao", "delete"), "no");

  assert.equal(reads("ei PDF ta Riya ke pathiye dao", "upload"), "yes");
  assert.equal(reads("ei chobi ta pathao", "upload"), "yes");
  assert.equal(reads("এই ফাইলটা পাঠিয়ে দাও", "upload"), "yes");
  assert.equal(reads("PDF pathao kintu upload korbe na", "upload"), "refused");

  assert.equal(reads("onumoti dao", "grant"), "yes");
  assert.equal(reads("অনুমতি দিন", "grant"), "yes");
  assert.equal(reads("onumoti dio na", "grant"), "refused");

  assert.equal(reads("rm -rf build chalao", "run"), "yes");
  assert.equal(reads("rm -rf build chalio na", "run"), "refused");
  assert.equal(reads("কমান্ডটা চালাও", "run"), "yes");
  assert.equal(reads("কমান্ডটা চালিও না", "run"), "refused");

  assert.equal(
    reads("draft lekho, pathio na. achha, pathiye dao", "send"),
    "yes",
  );
  assert.equal(
    reads("পাঠিও না, আচ্ছা পাঠিয়ে দাও", "send"),
    "yes",
  );
  assert.equal(
    reads("pathiye dao... na darao, pathio na", "send"),
    "refused",
  );
});
