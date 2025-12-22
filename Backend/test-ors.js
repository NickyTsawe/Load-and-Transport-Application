// test-ors.js
// const axios = require('axios');
import axios from "axios";

const ORS_API_KEY = process.env.ORS_API_KEY || "eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImZmYjg5M2FlNGUyMTQwZTVhZDViNWU4NzBjMzUzYjc4IiwiaCI6Im11cm11cjY0In0=";
const pickup = "Namibian Brewery";
console.log("ORS_API_KEY:", ORS_API_KEY);

async function testGeocode() {
  try {
    const res = await axios.get(
      "https://api.openrouteservice.org/geocode/search",
      {
        params: { api_key: ORS_API_KEY, text: pickup },
      }
    );
    console.log("Geocode result:", res.data);
  } catch (err) {
    console.error("Geocode error:", err.response?.data || err.message);
  }
}

testGeocode();
