describe("Login Page Tests", () => {
  beforeEach(() => {
    cy.visit("http://localhost:3000/login");
  });

  it("should display login form", () => {
    cy.get("h2").should("contain", "Login");
    cy.get("input[type=email]").should("be.visible");
    cy.get("input[type=password]").should("be.visible");
    cy.get("button[type=submit]").should("contain", "Login");
  });

  it("should show validation error if fields are empty", () => {
    cy.get("button[type=submit]").click();
    cy.get("input:invalid").should("have.length", 2); // email + password required
  });

  it("should allow typing in email and password fields", () => {
    cy.get("input[type=email]").type("test@example.com").should("have.value", "test@example.com");
    cy.get("input[type=password]").type("Password123").should("have.value", "Password123");
  });

  it("should handle invalid login attempt (mocked API)", () => {
    cy.intercept("POST", "http://localhost:5000/api/login", {
      statusCode: 401,
      body: { error: "Invalid credentials" }
    });

    cy.get("input[type=email]").type("wrong@example.com");
    cy.get("input[type=password]").type("wrongpass");
    cy.get("button[type=submit]").click();

    // Cypress can't check browser alert directly → so stub it
    cy.on("window:alert", (text) => {
      expect(text).to.contains("Invalid credentials");
    });
  });

  it("should login successfully as customer (mocked API)", () => {
    cy.intercept("POST", "http://localhost:5000/api/login", {
      statusCode: 200,
      body: { token: "fakeToken123", role: "customer" }
    });

    cy.get("input[type=email]").type("customer@example.com");
    cy.get("input[type=password]").type("Password123");
    cy.get("button[type=submit]").click();

    cy.url().should("include", "/customer-dashboard");
    cy.window().then((win) => {
      expect(win.localStorage.getItem("token")).to.eq("fakeToken123");
    });
  });

  it("should login successfully as driver (mocked API)", () => {
    cy.intercept("POST", "http://localhost:5000/api/login", {
      statusCode: 200,
      body: { token: "fakeToken456", role: "driver" }
    });

    cy.get("input[type=email]").type("driver@example.com");
    cy.get("input[type=password]").type("Password123");
    cy.get("button[type=submit]").click();

    cy.url().should("include", "/driver-dashboard");
    cy.window().then((win) => {
      expect(win.localStorage.getItem("token")).to.eq("fakeToken456");
    });
  });

  it("should navigate to forgot password page", () => {
    cy.contains("Forgot Password?").click();
    cy.url().should("include", "/forgot-password");
  });

  it("should go back to home when Back to Home is clicked", () => {
    cy.contains("Back to Home").click();
    cy.url().should("eq", "http://localhost:3000/");
  });
});
