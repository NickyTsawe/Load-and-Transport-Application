describe("Book Truck Page Tests", () => {
  beforeEach(() => {
    // Simulate logged-in customer
    cy.window().then((win) => {
      win.localStorage.setItem("token", "fakeCustomerToken");
    });
    cy.visit("http://localhost:3000/book-truck");
  });

  it("should display booking form", () => {
    cy.contains("Book a Truck").should("exist");
    cy.get("form").should("exist");
    cy.get("input[name=name]").should("be.visible");
    cy.get("input[name=phone]").should("be.visible");
    cy.get("input[name=location]").should("be.visible");
    cy.get("input[name=date]").should("be.visible"); // if date picker exists
    cy.get("button[type=submit]").should("contain", "Submit");
  });

  it("should show validation error if fields are empty", () => {
    cy.get("button[type=submit]").click();
    cy.get("input:invalid").should("have.length.at.least", 1);
  });

  it("should allow typing into form fields", () => {
    cy.get("input[name=name]").type("John Doe").should("have.value", "John Doe");
    cy.get("input[name=phone]").type("9876543210").should("have.value", "9876543210");
    cy.get("input[name=location]").type("Pune").should("have.value", "Pune");
    cy.get("input[name=date]").type("2025-08-30").should("have.value", "2025-08-30");
  });

  it("should submit booking successfully (mocked API)", () => {
    cy.intercept("POST", "http://localhost:5000/api/book-truck", {
      statusCode: 201,
      body: { message: "Booking successful!" }
    }).as("bookTruckRequest");

    cy.get("input[name=name]").type("Alice");
    cy.get("input[name=phone]").type("9998887777");
    cy.get("input[name=location]").type("Mumbai");
    cy.get("input[name=date]").type("2025-09-01");

    cy.get("button[type=submit]").click();

    cy.wait("@bookTruckRequest").its("response.statusCode").should("eq", 201);
    cy.contains("Booking successful!").should("exist");
  });

  it("should show error on failed booking (mocked API)", () => {
    cy.intercept("POST", "http://localhost:5000/api/book-truck", {
      statusCode: 400,
      body: { error: "Invalid booking request" }
    }).as("bookTruckRequestFail");

    cy.get("input[name=name]").type("Alice");
    cy.get("input[name=phone]").type("badnumber"); // invalid
    cy.get("input[name=location]").type("Delhi");
    cy.get("input[name=date]").type("2025-09-01");

    cy.get("button[type=submit]").click();

    cy.wait("@bookTruckRequestFail");
    cy.on("window:alert", (text) => {
      expect(text).to.contains("Invalid booking request");
    });
  });
});
