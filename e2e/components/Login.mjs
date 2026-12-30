export class Login {
  constructor(page) {
    this.page = page
  }

  async signIn(username = 'e2e_admin', password = 'e2e-password-123') {
    await this.page.goto('/login')
    await this.page.getByLabel('Username').fill(username)
    await this.page.getByLabel('Password').fill(password)
    const [response] = await Promise.all([
      this.page.waitForResponse((response) => response.url().endsWith('/api/v1/auth/login') && response.request().method() === 'POST'),
      this.page.getByRole('button', { name: 'Sign In' }).click(),
    ])
    if (response.ok()) await this.page.waitForURL('**/')
  }
}
