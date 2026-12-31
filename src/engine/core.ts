/**
 * Creaser Pure TypeScript Geometry & CAD Core
 *
 * Strictly zero React, zero DOM (`window`/`document`), and zero Three.js imports.
 * Safe to execute directly in Node.js, Vitest, Vercel serverless functions,
 * CLI pipelines, and future agentic tooling.
 */

export * from '../types/dieline';
export * from './presets';
export * from './rigidBoxGenerator';
export * from './dielineValidator';
export * from './box3dGeometry';
export type { Vec3 } from './box3dGeometry';
export * from './dxfExporter';
export * from './pdfExporter';
export * from './compartmentMeshEngine';
export * from './foamBooleanEngine';
export * from './insertAddonsEngine';
export * from './wrapBlockGeometry';
export * from './wrapUvLayout';
export * from './creaserFormat';
