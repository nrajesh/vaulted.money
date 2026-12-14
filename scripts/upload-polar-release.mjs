#!/usr/bin/env node
/**
 * Upload desktop release installers + SHA256SUMS.txt to a Polar File Downloads
 * benefit, keeping only the latest release active:
 *   - Newly uploaded files -> active in the benefit
 *   - Immediately previous active files -> deactivated (properties.archived = true)
 *   - Earlier archived files (N-2 and older) -> removed from benefit and deleted
 *
 * Required environment variables:
 *   POLAR_ACCESS_TOKEN   Organization access token with benefits:read, benefits:write, files:read, files:write
 *   POLAR_BENEFIT_ID     UUID of the Polar "downloadables" benefit
 *
 * Usage:
 *   node scripts/upload-polar-release.mjs --dir polar-assets [--dry-run]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const API_BASE = 'https://api.polar.sh/v1';
const CHUNK_SIZE = 10 * 1024 * 1024; // 10 MiB per multipart chunk

function parseArgs(argv) {
  let dir = '';
  let dryRun = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir') {
      dir = argv[i + 1] ?? '';
      i += 1;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '-h' || arg === '--help') {
      console.log('Usage: node scripts/upload-polar-release.mjs --dir <dir> [--dry-run]');
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (!dir) {
    throw new Error('Missing required --dir <dir> argument');
  }
  return { dir, dryRun };
}

function getMimeType(filename) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.dmg')) return 'application/x-apple-diskimage';
  if (lower.endsWith('.exe')) return 'application/vnd.microsoft.portable-executable';
  if (lower.endsWith('.deb')) return 'application/vnd.debian.binary-package';
  if (lower.endsWith('.appimage')) return 'application/x-executable';
  if (lower.endsWith('.txt')) return 'text/plain';
  if (lower.endsWith('.zip')) return 'application/zip';
  return 'application/octet-stream';
}

async function polarRequest(token, method, endpoint, body) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Polar API ${method} ${endpoint} failed (${response.status}): ${text}`);
  }

  if (response.status === 204) {
    return null;
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function uploadFileToPolar(token, filePath, onCreated) {
  const name = path.basename(filePath);
  const buffer = fs.readFileSync(filePath);
  const size = buffer.length;
  const mimeType = getMimeType(name);

  if (size === 0) {
    throw new Error(`Refusing to upload empty file: ${name}`);
  }

  const parts = [];
  for (let offset = 0, partNumber = 1; offset < size; offset += CHUNK_SIZE, partNumber += 1) {
    const end = Math.min(offset + CHUNK_SIZE, size);
    const chunk = buffer.subarray(offset, end);
    const sha256Base64 = crypto.createHash('sha256').update(chunk).digest('base64');
    parts.push({
      number: partNumber,
      chunk_start: offset,
      chunk_end: end,
      checksum_sha256_base64: sha256Base64,
    });
  }

  // An organization access token already names the organization, and Polar
  // refuses a request that sets organization_id as well (422 on 2.5.0).
  const created = await polarRequest(token, 'POST', '/files/', {
    service: 'downloadable',
    name,
    mime_type: mimeType,
    size,
    upload: { parts },
  });
  onCreated(created.id);

  const completedParts = [];
  for (const uploadPart of created.upload.parts) {
    const chunk = buffer.subarray(uploadPart.chunk_start, uploadPart.chunk_end);
    const partMeta = parts.find((p) => p.number === uploadPart.number);

    const putResponse = await fetch(uploadPart.url, {
      method: 'PUT',
      headers: uploadPart.headers ?? {},
      body: chunk,
    });

    if (!putResponse.ok) {
      const text = await putResponse.text().catch(() => '');
      throw new Error(`S3 PUT failed for ${name} part ${uploadPart.number} (${putResponse.status}): ${text}`);
    }

    const etag = putResponse.headers.get('etag');
    if (!etag) {
      throw new Error(`Missing ETag header from storage PUT for ${name} part ${uploadPart.number}`);
    }

    completedParts.push({
      number: uploadPart.number,
      checksum_etag: etag,
      checksum_sha256_base64: partMeta.checksum_sha256_base64,
    });
  }

  const completed = await polarRequest(token, 'POST', `/files/${created.id}/uploaded`, {
    id: created.upload.id,
    path: created.upload.path,
    parts: completedParts,
  });

  return completed?.id ?? created.id;
}

async function main() {
  const { dir, dryRun } = parseArgs(process.argv.slice(2));
  const token = process.env.POLAR_ACCESS_TOKEN;
  const benefitId = process.env.POLAR_BENEFIT_ID;

  if (!token) throw new Error('POLAR_ACCESS_TOKEN is not set');
  if (!benefitId) throw new Error('POLAR_BENEFIT_ID is not set');

  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(dir, entry.name))
    .sort();

  if (entries.length === 0) {
    throw new Error(`No files found in ${dir}`);
  }

  console.log(`Found ${entries.length} file(s) in ${dir}:`);
  for (const file of entries) {
    console.log(`  - ${path.basename(file)} (${fs.statSync(file).size} bytes)`);
  }

  const benefit = await polarRequest(token, 'GET', `/benefits/${benefitId}`);
  const organizationId = benefit.organization_id;
  const existingFiles = benefit.properties?.files ?? [];
  const existingArchived = benefit.properties?.archived ?? {};

  const toDeactivate = existingFiles.filter((id) => !existingArchived[id]);
  const toDelete = existingFiles.filter((id) => existingArchived[id] === true);

  console.log(`\nPolar benefit: ${benefit.description ?? benefitId} (org=${organizationId})`);
  console.log(`  Currently active (will deactivate) : ${toDeactivate.length}`);
  console.log(`  Already archived (will delete)     : ${toDelete.length}`);

  if (dryRun) {
    console.log('\nDry run complete. No files were uploaded, updated, or deleted.');
    return;
  }

  const newFileIds = [];
  // Every file this run creates, finished or not. If any upload fails, these
  // are deleted again, so a retry does not leave stray copies on Polar that
  // the benefit never lists (and the cleanup below would never find).
  const createdIds = [];
  try {
    for (const filePath of entries) {
      const name = path.basename(filePath);
      console.log(`Uploading ${name}...`);
      const fileId = await uploadFileToPolar(token, filePath, (id) => createdIds.push(id));
      console.log(`  -> uploaded as ${fileId}`);
      newFileIds.push(fileId);
    }
  } catch (error) {
    console.error(`Upload failed; deleting the ${createdIds.length} file(s) this run created...`);
    for (const id of createdIds) {
      try {
        await polarRequest(token, 'DELETE', `/files/${id}`);
      } catch (cleanupError) {
        console.error(`  could not delete ${id}: ${cleanupError.message}`);
      }
    }
    throw error;
  }

  const nextFiles = [...newFileIds, ...toDeactivate];
  const nextArchived = {};
  for (const id of newFileIds) {
    nextArchived[id] = false;
  }
  for (const id of toDeactivate) {
    nextArchived[id] = true;
  }

  console.log(`\nUpdating benefit ${benefitId} (${newFileIds.length} active, ${toDeactivate.length} deactivated)...`);
  await polarRequest(token, 'PATCH', `/benefits/${benefitId}`, {
    type: benefit.type,
    properties: {
      files: nextFiles,
      archived: nextArchived,
    },
  });

  for (const oldId of toDelete) {
    console.log(`Deleting earlier archived file ${oldId}...`);
    try {
      await polarRequest(token, 'DELETE', `/files/${oldId}`);
    } catch (error) {
      if (String(error.message).includes('(404)')) {
        console.log(`  -> ${oldId} already deleted`);
      } else {
        throw error;
      }
    }
  }

  console.log('\nPolar release update complete.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
