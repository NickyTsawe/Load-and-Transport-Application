describe('Login Page', () => {
  it('should log in with valid credentials', () => {
    cy.visit('http://localhost:3000/Login');

    cy.get('input[name="email"]').type('test@example.com');
    cy.get('input[name="password"]').type('password123');
    cy.get('button[type="submit"]').click();

    cy.contains('Dashboard'); // after login
  });
});