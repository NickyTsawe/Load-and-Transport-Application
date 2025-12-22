describe('React App Test', () => {
  it('should load the homepage', () => {
    cy.visit('http://localhost:3000') // start your React app first
    cy.contains('Home') 
  })
})

