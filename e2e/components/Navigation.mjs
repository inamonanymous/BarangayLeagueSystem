export class Navigation {
  constructor(page) {
    this.page = page
    this.nav = page.getByRole('navigation', { name: 'Main navigation' })
  }

  async open(name) {
    await this.nav.getByRole('link', { name, exact: true }).click()
  }
}
