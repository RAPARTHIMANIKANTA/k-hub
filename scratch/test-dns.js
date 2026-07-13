const dns = require("dns");

dns.resolve4("generativelanguage.googleapis.com", (err, addresses) => {
  if (err) {
    console.error("DNS Resolution Failed for Google Gemini API:", err);
  } else {
    console.log("DNS Resolution Successful. Addresses:", addresses);
  }
});
