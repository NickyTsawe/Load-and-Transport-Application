const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    baseUrl: "http://localhost:3000", // your React app URL
    setupNodeEvents(on, config) {
      // implement node event listeners here if needed
    },
  },
});
