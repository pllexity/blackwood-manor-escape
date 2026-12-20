/**
 * O(1) 2D Uniform Spatial Hash Grid for colliders and interactables.
 * Even if the estate scales 100x larger (thousands of walls/props), per-frame
 * collision and proximity queries only inspect the player's 3x3 neighborhood cells.
 */
export class SpatialGrid {
  constructor(cellSize = 4.0) {
    this.cellSize = cellSize;
    this.cells = new Map();
    this.totalItems = 0;
    this._queryResult = [];
    this._seenStamp = 0;
  }

  _key(cx, cz) {
    return `${cx},${cz}`;
  }

  insert(item, minX, maxX, minZ, maxZ) {
    const startX = Math.floor(minX / this.cellSize);
    const endX = Math.floor(maxX / this.cellSize);
    const startZ = Math.floor(minZ / this.cellSize);
    const endZ = Math.floor(maxZ / this.cellSize);

    item._spatialStamp = 0;
    this.totalItems += 1;

    for (let cx = startX; cx <= endX; cx++) {
      for (let cz = startZ; cz <= endZ; cz++) {
        const key = this._key(cx, cz);
        let bucket = this.cells.get(key);
        if (!bucket) {
          bucket = [];
          this.cells.set(key, bucket);
        }
        bucket.push(item);
      }
    }
  }

  /**
   * Zero-allocation query returning deduplicated items overlapping radius around (x, z).
   */
  queryRadius(x, z, radius) {
    this._seenStamp += 1;
    const stamp = this._seenStamp;
    const out = this._queryResult;
    out.length = 0;

    const minCx = Math.floor((x - radius) / this.cellSize);
    const maxCx = Math.floor((x + radius) / this.cellSize);
    const minCz = Math.floor((z - radius) / this.cellSize);
    const maxCz = Math.floor((z + radius) / this.cellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = this.cells.get(this._key(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (item._spatialStamp !== stamp) {
            item._spatialStamp = stamp;
            out.push(item);
          }
        }
      }
    }
    return out;
  }
}
