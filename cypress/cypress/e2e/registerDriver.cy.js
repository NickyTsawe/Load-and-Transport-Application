describe("Register Driver Page Tests", () => {
  beforeEach(() => {
    cy.visit("http://localhost:3000/register-driver");
  });

  it("should display driver registration form", () => {
    cy.contains("Register Driver").should("exist");
    cy.get("input[name=name]").should("be.visible");
    cy.get("input[name=email]").should("be.visible");
    cy.get("input[name=password]").should("be.visible");
    cy.get("input[name=licenseNumber]").should("be.visible");
    cy.get("button[type=submit]").should("contain", "Register");
  });

  it("should show validation error if fields are empty", () => {
    cy.get("button[type=submit]").click();
    cy.get("input:invalid").should("have.length.at.least", 1);
  });

  it("should allow typing into fields", () => {
    cy.get("input[name=name]").type("Driver One").should("have.value", "Driver One");
    cy.get("input[name=email]").type("driver1@example.com").should("have.value", "driver1@example.com");
    cy.get("input[name=password]").type("DriverPass123").should("have.value", "DriverPass123");
    cy.get("input[name=licenseNumber]").type("MH123456").should("have.value", "MH123456");
  });

  it("should successfully register a driver (mocked API)", () => {
    cy.intercept("POST", "http://localhost:5000/api/register-driver", {
      statusCode: 201,
      body: { message: "Driver registered successfully" }
    });

    cy.get("input[name=name]").type("Driver Test");
    cy.get("input[name=email]").type("driver@example.com");
    cy.get("input[name=password]").type("DriverPass123");
    cy.get("input[name=licenseNumber]").type("MH987654");
    cy.get("button[type=submit]").click();

    cy.url().should("include", "/Login"); // assuming redirect to login
  });
});
