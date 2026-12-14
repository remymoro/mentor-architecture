/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // Chapitre 04
    {
      name: 'no-circular',
      comment: 'Un cycle fusionne en pratique les modules qu\'il relie (leçon 4.3)',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    // Chapitre 06 (leçon 6.4)
    {
      name: 'domaine-pur',
      comment: 'Le domaine n\'importe rien d\'autre que le domaine : ni NestJS, ni TypeORM, ni les adapters',
      severity: 'error',
      from: { path: '^src/[^/]+/domain/' },
      to: { pathNot: ['^src/[^/]+/domain/'] },
    },
    {
      name: 'application-sans-adapters',
      comment: 'Les cas d\'usage et les ports ignorent les adapters et les frameworks',
      severity: 'error',
      from: { path: '^src/[^/]+/application/' },
      to: { path: ['^src/[^/]+/adapters/', '^node_modules/(@nestjs|@nestjs-cls|nestjs-cls|typeorm|stripe|@sendgrid)'] },
    },
    {
      name: 'pas-d-acces-interne-entre-composants',
      comment: 'Un contexte passe par le contrat public d\'un autre (son index.ts), jamais par son domaine, son application ou ses adapters (leçons 6.4 et 8.4)',
      severity: 'error',
      from: { path: '^src/([^/]+)/' },
      to: { path: '^src/([^/]+)/(domain|application|adapters)/', pathNot: '^src/$1/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    reporterOptions: {
      mermaid: { minify: false },
    },
  },
};
