describe("Home Page Tests", () => {
  beforeEach(() => {
    cy.visit("http://localhost:3000/");
  });

  it("should display navbar with correct links", () => {
    cy.get(".navbar-title").should("contain", "The  Loading And Transporting Application");

    cy.get(".navbar-links li").should("have.length", 4);

    cy.contains("Home").should("have.attr", "href", "/");
    cy.contains("Login").should("have.attr", "href", "/login");
    cy.contains("Register Customer").should("have.attr", "href", "/register-customer");
    cy.contains("Register Driver").should("have.attr", "href", "/register-driver");
  });

  it("should display hero section", () => {
    cy.get(".hero h1").should("contain", "Move Goods Fast");
    cy.get(".hero p").should("contain", "Find reliable mini trucks");
  });

  it("should navigate to Register Customer when clicking Get Started", () => {
    cy.contains("Get Started").click();
    cy.url().should("include", "/register-customer");
  });

  it("should display footer", () => {
    cy.get(".footer").should("contain", "© 2025 The Loading and Transporting Application. All rights reserved.");
  });
});
