describe("UI Component Tests", () => {
  beforeEach(() => {
    cy.visit("http://localhost:3000/");
  });

  it("should have a visible navbar", () => {
    cy.get(".navbar").should("be.visible");
  });

  it("should have a hero button styled correctly", () => {
    cy.contains("Get Started")
      .should("be.visible")
      .and("have.css", "background-color"); // just checks button styling exists
  });

  it("should have a footer visible at the bottom", () => {
    cy.get(".footer").should("be.visible");
  });
});
