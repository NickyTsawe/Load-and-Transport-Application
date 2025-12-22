describe("Driver Dashboard Tests", () => {
  beforeEach(() => {
    // Mock login first
    cy.window().then((win) => {
      win.localStorage.setItem("token", "fakeDriverToken");
    });
    cy.visit("http://localhost:3000/driver-dashboard");
  });

  it("should display navbar and title", () => {
    cy.get(".navbar").should("be.visible");
    cy.contains("Driver Dashboard").should("exist");
  });

  it("should navigate to Available Jobs page", () => {
    cy.contains("Available Jobs").click();
    cy.url().should("include", "/available-jobs");
  });

  it("should navigate to My Jobs page", () => {
    cy.contains("My Jobs").click();
    cy.url().should("include", "/driver-jobs");
  });

  it("should logout and redirect to login page", () => {
    cy.contains("Logout").click();
    cy.url().should("include", "/login");
    cy.window().then((win) => {
      expect(win.localStorage.getItem("token")).to.be.null;
    });
  });
});
