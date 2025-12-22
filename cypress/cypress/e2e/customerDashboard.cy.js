describe("Customer Dashboard Tests", () => {
  beforeEach(() => {
    // Mock login first
    cy.window().then((win) => {
      win.localStorage.setItem("token", "fakeCustomerToken");
    });
    cy.visit("http://localhost:3000/customer-dashboard");
  });

  it("should display navbar and title", () => {
    cy.get(".navbar").should("be.visible");
    cy.contains("Customer Dashboard").should("exist");
  });

  it("should navigate to Book Truck page", () => {
    cy.contains("Book a Truck").click();
    cy.url().should("include", "/book-truck");
  });

  it("should navigate to View Bookings page", () => {
    cy.contains("View Bookings").click();
    cy.url().should("include", "/customer-bookings");
  });

  it("should logout and redirect to login page", () => {
    cy.contains("Logout").click();
    cy.url().should("include", "/login");
    cy.window().then((win) => {
      expect(win.localStorage.getItem("token")).to.be.null;
    });
  });
});
