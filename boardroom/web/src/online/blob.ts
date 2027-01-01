/** Stands in the page for the connector's hashing, which needs Node. The page never needs it: GitHub gives each file's hash. */
export function blobSha(): never {
  throw new Error('a file without its hash');
}
