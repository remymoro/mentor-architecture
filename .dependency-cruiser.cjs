/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  // Chapitre 04 : les cycles font échouer le build. D'autres règles suivront aux chapitres 06 et 10.
  forbidden: [
    {
      name: 'no-circular',
      comment: 'Un cycle fusionne en pratique les modules qu\'il relie (leçon 4.3)',
      severity: 'error',
      from: {},
      to: { circular: true },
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
