describe("Register Customer Page Tests", () => {
  beforeEach(() => {
    cy.visit("http://localhost:3000/register-customer");
  });

  it("should display registration form", () => {
    cy.contains("Register Customer").should("exist");
    cy.get("input[name=name]").should("be.visible");
    cy.get("input[name=email]").should("be.visible");
    cy.get("input[name=password]").should("be.visible");
    cy.get("input[name=phonenumber]").should("be.visible");
    cy.get("button[type=submit]").should("contain", "Register");
  });

  it("should show validation error if fields are empty", () => {
    cy.get("button[type=submit]").click();
    cy.get("input:invalid").should("have.length.at.least", 1);
  });

  it("should allow typing into fields", () => {
    cy.get("input[name=name]").type("").should("have.value", "J");
    cy.get("input[name=email]").type("john@example.com").should("have.value", "");
    cy.get("input[name=password]").type("Password123").should("have.value", "Password123");
    cy.get("input[name=phonenumber]").type("9876543210").should("have.value", "9876543210");
  });

  it("should successfully register a customer (mocked API)", () => {
    cy.intercept("POST", "http://localhost:5000/api/register-customer", {
      statusCode: 201,
      body: { message: "Customer registered successfully" }
    });

    cy.get("input[name=name]").type(" ");
    cy.get("input[name=email]").type(" ");
    cy.get("input[name=password]").type(" ");
    cy.get("input[name=phonenumber]").type("");
    cy.get("button[type=submit]").click();

    cy.url().should("include", "/Login"); // assuming redirect to login
  });
});
