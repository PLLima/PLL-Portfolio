// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const mongoose = require('../../server/node_modules/mongoose');
const {
  Professional,
  Resume,
  fetchSanitizedPortfolio,
} = require('../../server/portfolioData.js');
require('../../server/fetch-db.js');

const SERVER_DIR = path.resolve(__dirname, '../../server');
const SOURCE_EXTENSIONS = new Set(['.js', '.cjs', '.mjs', '.ts', '.cts', '.mts']);

const ALLOWED_COLLECTIONS = new Set(['professionals', 'resumes']);
const ALLOWED_MODEL_NAMES = new Set(['Professional', 'Resume']);

const PRIVATE_COLLECTION_PATTERN =
  /^(applications|job[-_]?postings|cover[-_]?letters|companies)$/i;

const COLLECTION_ACCESS_METHODS = new Set([
  'collection',
  'createCollection',
  'getCollection',
]);

const CROSS_COLLECTION_STAGE_KEYS: Record<string, string[]> = {
  $lookup: ['from'],
  $graphLookup: ['from'],
  $unionWith: ['coll'],
  $merge: ['into'],
  $out: ['coll'],
};

function collectServerSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
      continue;
    }

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectServerSourceFiles(fullPath));
    } else if (entry.isFile() && SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files.sort();
}

function readStaticString(node: ts.Node | undefined): string | null {
  if (!node) {
    return null;
  }
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  return null;
}

function readPropertyName(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name)) {
    return name.text;
  }
  if (ts.isStringLiteral(name) || ts.isNoSubstitutionTemplateLiteral(name)) {
    return name.text;
  }
  if (ts.isComputedPropertyName(name)) {
    return readStaticString(name.expression);
  }
  return null;
}

function readMemberAccess(
  node: ts.Expression
): { object: ts.Expression; member: string | null } | null {
  if (ts.isPropertyAccessExpression(node)) {
    return { object: node.expression, member: node.name.text };
  }
  if (ts.isElementAccessExpression(node)) {
    return {
      object: node.expression,
      member: readStaticString(node.argumentExpression),
    };
  }
  return null;
}

function endsWithIdentifier(expr: ts.Expression, identifierName: string): boolean {
  if (ts.isIdentifier(expr)) {
    return expr.text === identifierName;
  }
  const access = readMemberAccess(expr);
  return access?.member === identifierName;
}

function extractStageTargetCollection(
  stageName: string,
  initializer: ts.Expression
): string | null {
  const direct = readStaticString(initializer);
  if (direct !== null) {
    return direct;
  }

  if (ts.isObjectLiteralExpression(initializer)) {
    const candidateKeys = CROSS_COLLECTION_STAGE_KEYS[stageName] || [];
    for (const prop of initializer.properties) {
      if (!ts.isPropertyAssignment(prop)) {
        continue;
      }
      const propName = readPropertyName(prop.name);
      if (propName && candidateKeys.includes(propName)) {
        const directTarget = readStaticString(prop.initializer);
        if (directTarget !== null) {
          return directTarget;
        }
        if (ts.isObjectLiteralExpression(prop.initializer)) {
          for (const nested of prop.initializer.properties) {
            if (
              ts.isPropertyAssignment(nested) &&
              readPropertyName(nested.name) === 'coll'
            ) {
              return readStaticString(nested.initializer);
            }
          }
        }
      }
    }
  }

  return null;
}

function findCollectionBoundaryViolations(source: string, fileLabel: string): string[] {
  const ext = path.extname(fileLabel).toLowerCase();
  const scriptKind =
    ext === '.ts' || ext === '.cts' || ext === '.mts'
      ? ts.ScriptKind.TS
      : ts.ScriptKind.JS;
  const sourceFile = ts.createSourceFile(
    fileLabel,
    source,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  );
  const violations: string[] = [];

  const record = (node: ts.Node, message: string) => {
    const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    violations.push(`${fileLabel}:${line + 1}: ${message}`);
  };

  const visit = (node: ts.Node) => {
    // 1. Flag any string literal naming a private collection anywhere in server code.
    const literalValue = readStaticString(node);
    if (literalValue !== null && PRIVATE_COLLECTION_PATTERN.test(literalValue.trim())) {
      record(node, `references private collection "${literalValue.trim()}"`);
    }

    // 2. Validate `{ collection: ... }` options and cross-collection aggregation stages.
    if (ts.isPropertyAssignment(node)) {
      const propName = readPropertyName(node.name);
      if (propName === 'collection') {
        const target = readStaticString(node.initializer);
        if (target === null || !ALLOWED_COLLECTIONS.has(target)) {
          record(
            node,
            `disallowed schema collection option (${target ? `"${target}"` : 'non-literal expression'})`
          );
        }
      } else if (propName && propName in CROSS_COLLECTION_STAGE_KEYS) {
        const target = extractStageTargetCollection(propName, node.initializer);
        if (target === null || !ALLOWED_COLLECTIONS.has(target)) {
          record(
            node,
            `disallowed ${propName} target collection (${target ? `"${target}"` : 'non-literal expression'})`
          );
        }
      }
    }

    // 3. Validate `.collection(...)`, `.createCollection(...)`, `.getCollection(...)`, and `.model(...)` calls.
    if (ts.isCallExpression(node)) {
      const access = readMemberAccess(node.expression);
      const calleeName = access
        ? access.member
        : ts.isIdentifier(node.expression)
          ? node.expression.text
          : null;

      if (calleeName && COLLECTION_ACCESS_METHODS.has(calleeName)) {
        const target = readStaticString(node.arguments[0]);
        if (target === null || !ALLOWED_COLLECTIONS.has(target)) {
          record(
            node,
            `disallowed .${calleeName}() target (${target ? `"${target}"` : 'non-literal or missing argument'})`
          );
        }
      }

      if (calleeName === 'set' && readStaticString(node.arguments[0]) === 'collection') {
        const target = readStaticString(node.arguments[1]);
        if (target === null || !ALLOWED_COLLECTIONS.has(target)) {
          record(
            node,
            `disallowed .set('collection', ...) target (${target ? `"${target}"` : 'non-literal or missing argument'})`
          );
        }
      }

      if (calleeName === 'model') {
        const modelName = readStaticString(node.arguments[0]);
        if (modelName === null || !ALLOWED_MODEL_NAMES.has(modelName)) {
          record(
            node,
            `disallowed Mongoose model registration (${modelName ? `"${modelName}"` : 'non-literal expression'})`
          );
        }
        if (node.arguments.length >= 3) {
          const explicitCollection = readStaticString(node.arguments[2]);
          if (
            explicitCollection === null ||
            !ALLOWED_COLLECTIONS.has(explicitCollection)
          ) {
            record(
              node,
              `disallowed explicit collection argument to model() (${explicitCollection ? `"${explicitCollection}"` : 'non-literal expression'})`
            );
          }
        }
      }
    }

    // 4. Validate `*.models.<Model>` and `*.collections.<collection>` lookups.
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      const access = readMemberAccess(node);
      if (access) {
        if (endsWithIdentifier(access.object, 'models')) {
          if (access.member === null || !ALLOWED_MODEL_NAMES.has(access.member)) {
            record(
              node,
              `disallowed models registry access (${access.member ? `"${access.member}"` : 'dynamic key'})`
            );
          }
        } else if (endsWithIdentifier(access.object, 'collections')) {
          if (access.member === null || !ALLOWED_COLLECTIONS.has(access.member)) {
            record(
              node,
              `disallowed collections map access (${access.member ? `"${access.member}"` : 'dynamic key'})`
            );
          }
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return violations;
}

describe('Server MongoDB collection boundary guard', () => {
  it('verifies every file under server/ only references professionals and resumes', () => {
    const serverFiles = collectServerSourceFiles(SERVER_DIR);
    const relativeNames = serverFiles.map((file) =>
      path.relative(SERVER_DIR, file).replace(/\\/g, '/')
    );

    expect(relativeNames).toEqual(
      expect.arrayContaining([
        'fetch-db.js',
        'index.js',
        'portfolioData.js',
        'sanitizePortfolio.js',
      ])
    );

    const violations: string[] = [];
    for (const filePath of serverFiles) {
      const relPath = path.relative(path.resolve(SERVER_DIR, '..'), filePath);
      const source = fs.readFileSync(filePath, 'utf8');
      violations.push(...findCollectionBoundaryViolations(source, relPath));
    }

    expect(violations).toEqual([]);
  });

  it('registers Mongoose models strictly for professionals and resumes', () => {
    expect(Professional.collection.name).toBe('professionals');
    expect(Resume.collection.name).toBe('resumes');

    const registeredModelNames = Object.keys(mongoose.models).sort();
    const registeredCollections = Object.values(mongoose.models)
      .map((model: { collection: { name: string } }) => model.collection.name)
      .sort();

    expect(registeredModelNames).toEqual(['Professional', 'Resume']);
    expect(registeredCollections).toEqual(['professionals', 'resumes']);
  });

  it('reads only Professional and Resume when executing fetchSanitizedPortfolio', async () => {
    const inventedId = '112233445566778899aabbcc';
    const profileId = new mongoose.Types.ObjectId(inventedId);
    const modelSpy = vi.spyOn(mongoose, 'model');
    const collectionSpy = vi.spyOn(mongoose.connection, 'collection');

    const professionalFindSpy = vi.spyOn(Professional, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: profileId,
        name: 'Pedro Lubaszewski Lima',
        contact: { email: 'contact@pllima.com' },
        projects: [],
      }),
    });
    const resumeFindSpy = vi.spyOn(Resume, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([]),
    });

    const result = await fetchSanitizedPortfolio({ professionalId: inventedId });

    expect(result).not.toBeNull();
    expect(professionalFindSpy).toHaveBeenCalledTimes(1);
    expect(resumeFindSpy).toHaveBeenCalledTimes(1);
    expect(modelSpy).not.toHaveBeenCalled();
    expect(collectionSpy).not.toHaveBeenCalled();
  });

  it('catches attempts to read private or unauthorized collections while allowing clean server code', () => {
    const cleanSource = `
      // Private collections like applications, jobPostings, coverLetters, and companies are never read.
      const professionalSchema = new mongoose.Schema({}, { strict: false, collection: 'professionals' });
      const resumeSchema = new mongoose.Schema({}, { strict: false, collection: 'resumes' });
      const Professional = mongoose.models.Professional || mongoose.model('Professional', professionalSchema);
      const Resume = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
      const raw = db.collection('resumes');
    `;
    expect(findCollectionBoundaryViolations(cleanSource, 'clean.js')).toEqual([]);

    const disallowedSamples: Array<[string, string]> = [
      [
        'schema for applications',
        `new mongoose.Schema({}, { collection: 'applications' });`,
      ],
      [
        'schema for jobPostings',
        `new mongoose.Schema({}, { collection: 'jobPostings' });`,
      ],
      [
        'schema for coverLetters',
        `new mongoose.Schema({}, { collection: 'coverLetters' });`,
      ],
      [
        'schema for companies',
        `new mongoose.Schema({}, { collection: 'companies' });`,
      ],
      [
        'schema for an unknown collection',
        `new mongoose.Schema({}, { collection: 'privateNotes' });`,
      ],
      [
        'schema.set("collection", ...) override',
        `schema.set('collection', 'privateNotes');`,
      ],
      [
        'model registration for CoverLetter',
        `mongoose.model('CoverLetter', new mongoose.Schema({}));`,
      ],
      [
        'explicit 3rd-arg collection override on model()',
        `mongoose.model('Resume', schema, 'applications');`,
      ],
      [
        'bare destructured model() call',
        `const JobPosting = model('JobPosting', schema);`,
      ],
      [
        'direct driver db.collection() call',
        `db.collection('companies').find({});`,
      ],
      [
        'bracket-access collection() call',
        `mongoose.connection['collection']('jobPostings').find({});`,
      ],
      [
        'dynamic collection name variable',
        `const target = getTarget(); db.collection(target);`,
      ],
      [
        'mongoose.models private lookup',
        `const App = mongoose.models.Application;`,
      ],
      [
        'mongoose.connection.collections private lookup',
        `const col = mongoose.connection.collections.applications;`,
      ],
      [
        'aggregation $lookup into applications',
        `Professional.aggregate([{ $lookup: { from: 'applications', localField: '_id', foreignField: 'professionalId', as: 'a' } }]);`,
      ],
      [
        'aggregation $unionWith into coverLetters',
        `Resume.aggregate([{ $unionWith: { coll: 'coverLetters' } }]);`,
      ],
    ];

    for (const [label, sample] of disallowedSamples) {
      expect(
        findCollectionBoundaryViolations(sample, 'bad.js'),
        `Expected violation for: ${label}`
      ).not.toEqual([]);
    }
  });
});
