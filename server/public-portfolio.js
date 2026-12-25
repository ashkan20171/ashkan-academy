import { randomBytes } from 'node:crypto'

export function createPortfolioShareToken() {
  return randomBytes(24).toString('base64url')
}

export function isValidPortfolioShareToken(token) {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{32}$/.test(token)
}

export function publicPortfolioPayload(profile, items, certificates) {
  return {
    profile: {
      name: profile.name,
      headline: profile.headline || '',
      summary: profile.summary || '',
      skills: JSON.parse(profile.skills_json || '[]'),
      languages: JSON.parse(profile.languages_json || '[]'),
      experience: JSON.parse(profile.experience_json || '[]'),
      education: JSON.parse(profile.education_json || '[]'),
      updatedAt: profile.updated_at,
    },
    projects: items.map(item => ({ title: item.title, description: item.description, url: item.url, technologies: JSON.parse(item.technologies_json || '[]') })),
    certificates: certificates.map(item => ({ serial: item.serial, issuedAt: item.issued_at, courseTitle: item.course_title })),
  }
}
