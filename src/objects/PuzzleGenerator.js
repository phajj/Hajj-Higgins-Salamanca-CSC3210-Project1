import * as THREE from "three";
import { PuzzlePiece } from "./PuzzlePiece.js";
/**
 * This object is responsible for helping to generate the puzzle pieces for the octagon puzzle
 * @author Laura Salamanca
 */
export class PuzzleGenerator {
  /**
   * Creates a generator for an octagon puzzle of the given size and piece count
   * @param {number} radius the radius of the octagon puzzle board
   * @param {number} pieceCount how many pieces to cut the puzzle into
   */
  constructor(radius, pieceCount) {
    this.radius = radius;
    this.pieceCount = pieceCount;
  }

  /**
   * Checks if a point is inside the octagon
   * @param {*} x the x coordinate of the point
   * @param {*} y the y coordinate of the point
   * @returns
   */
  isInsideOctagon(x, y) {
    const r = this.radius;

    return (
      Math.abs(x) <= r * Math.cos(Math.PI / 8) &&
      Math.abs(y) <= r * Math.cos(Math.PI / 8) &&
      Math.abs(x) + Math.abs(y) <= r * Math.sqrt(2) * Math.cos(Math.PI / 8)
    );
  }

  /**
   * Generates one random point per puzzle piece inside the octagon and returns them as a THREE.Points object
   * The points are used to generate the random puzzle pieces
   * @returns {THREE.Points} the generated points
   */
  generateRandomPoints() {
    const vertices = new Float32Array(this.pieceCount * 2);
    const colors = new Float32Array(this.pieceCount * 3);

    this.points = [];

    //Generate one random point and color per puzzle piece
    for (let i = 0; i < this.pieceCount; i++) {
      let x;
      let y;

      do {
        x = THREE.MathUtils.randFloat(-this.radius, this.radius);
        y = THREE.MathUtils.randFloat(-this.radius, this.radius);
      } while (!this.isInsideOctagon(x, y));

      this.points.push(new THREE.Vector2(x, y));

      vertices[i * 2] = x;
      vertices[i * 2 + 1] = y;

      colors[i * 3] = Math.random();
      colors[i * 3 + 1] = Math.random();
      colors[i * 3 + 2] = Math.random();
    }

    const pointGeometry = new THREE.BufferGeometry();

    pointGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(vertices, 2),
    );

    pointGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const pointMaterial = new THREE.PointsMaterial({
      vertexColors: true,
      size: 1.0,
    });

    const pointMesh = new THREE.Points(pointGeometry, pointMaterial);

    return pointMesh;
  }

  /**
   * Gets the vertices of the octagon as an array of THREE.Vector2 objects
   * Used to generate the puzzle pieces by clipping the octagon with the random points
   * @returns
   */
  getOctagonVertices() {
    const vertices = [];

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;

      vertices.push(
        new THREE.Vector2(
          this.radius * Math.cos(angle),
          this.radius * Math.sin(angle),
        ),
      );
    }

    return vertices;
  }

  /**
   * Clips a polygon with a line defined by two points
   * Assisted by ChatGPT
   * @param {*} polygon the polygon to clip
   * @param {*} a the first point defining the line
   * @param {*} b the second point defining the line
   * @returns the clipped polygon
   */
  clipPolygon(polygon, a, b) {
    const result = [];

    //Find direction between a and b
    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const boundary = (b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y) / 2;

    for (let i = 0; i < polygon.length; i++) {
      const current = polygon[i];
      const previous = polygon[(i + polygon.length - 1) % polygon.length];

      const currentValue = dx * current.x + dy * current.y;

      const previousValue = dx * previous.x + dy * previous.y;

      const currentInside = currentValue <= boundary;
      const previousInside = previousValue <= boundary;

      if (currentInside && previousInside) {
        // Both points are inside
        result.push(current);
      } else if (previousInside && !currentInside) {
        // Leaving the polygon
        result.push(this.getIntersection(previous, current, dx, dy, boundary));
      } else if (!previousInside && currentInside) {
        // Entering the polygon
        result.push(this.getIntersection(previous, current, dx, dy, boundary));

        result.push(current);
      }
    }

    return result;
  }

  /**
   * Gets the intersection point of a line and a plane
   * Assisted by ChatGPT
   * @param {*} p1 the first point on the line
   * @param {*} p2 the second point on the line
   * @param {*} dx the x-component of the plane normal
   * @param {*} dy the y-component of the plane normal
   * @param {*} boundary the distance from the origin to the plane
   * @returns the intersection point
   */
  getIntersection(p1, p2, dx, dy, boundary) {
    const x1 = p1.x;
    const y1 = p1.y;

    const x2 = p2.x;
    const y2 = p2.y;

    const denominator = dx * (x2 - x1) + dy * (y2 - y1);

    const t = (boundary - dx * x1 - dy * y1) / denominator;

    return new THREE.Vector2(x1 + t * (x2 - x1), y1 + t * (y2 - y1));
  }

  /**
   * Generates the puzzle pieces by clipping the octagon with the random points
   * Assisted by ChatGPT
   * @returns an array of arrays of THREE.Vector2 objects representing the puzzle pieces
   */
  generatePuzzlePieces() {
    const octagon = this.getOctagonVertices();
    const pieces = [];

    // Make sure random points exist
    if (!this.points || this.points.length === 0) {
      this.generateRandomPoints();
    }

    // Create one piece for each random point
    for (let i = 0; i < this.points.length; i++) {
      let polygon = [...octagon];

      const currentPoint = this.points[i];

      // Cut the octagon using every other point
      for (let j = 0; j < this.points.length; j++) {
        if (i === j) {
          continue;
        }

        const otherPoint = this.points[j];

        polygon = this.clipPolygon(polygon, currentPoint, otherPoint);

        // If the polygon disappears, stop
        if (polygon.length === 0) {
          break;
        }
      }

      pieces.push(polygon);
    }

    return pieces;
  }

  /**
   * Generates the puzzle mesh by creating a PuzzlePiece for each piece and adding it to a THREE.Group
   * @returns a THREE.Group containing the puzzle pieces
   */
  generatePuzzleMesh() {
    const pieces = this.generatePuzzlePieces();

    const group = new THREE.Group();

    for (let i = 0; i < pieces.length; i++) {
      const color = new THREE.Color(
        Math.random(),
        Math.random(),
        Math.random(),
      );

      const piece = new PuzzlePiece(pieces[i], color, i, this.radius);

      group.add(piece);
    }

    return group;
  }

  /**
   * Assisted by Claude
   * Moves every piece in the group to a random on-screen spawn position where
   * it overlaps neither the puzzle board nor any other piece. Each piece is
   * treated as its bounding circle, which fully contains the piece, so circles
   * that don't overlap guarantee the pieces don't either.
   * @param {THREE.Group} group the group of PuzzlePiece objects to scatter
   * @param {number} halfWidth half the width of the visible viewport
   * @param {number} halfHeight half the height of the visible viewport
   * @param {number} boardRadius outer radius of the puzzle board, including its outline
   * @returns {boolean} true if every piece was placed, false if the viewport is too small to fit them all
   */
  scatterPieces(group, halfWidth, halfHeight, boardRadius) {
    // Bounding circles of the pieces placed so far, as { x, y, radius }
    const placedCircles = [];

    /*
     * Place the largest pieces first, while the screen is still open, and
     * fit the smaller ones into the gaps left over. This packs the pieces
     * tighter, so a small window needs less zooming out.
     */
    const piecesLargestFirst = [...group.children];
    piecesLargestFirst.sort(compareLargestFirst);

    for (const piece of piecesLargestFirst) {
      const spawnPoint = this.findFreeSpawnPoint(
        piece.boundingRadius,
        placedCircles,
        halfWidth,
        halfHeight,
        boardRadius,
      );

      if (spawnPoint === null) {
        return false;
      }

      placedCircles.push({
        x: spawnPoint.x,
        y: spawnPoint.y,
        radius: piece.boundingRadius,
      });

      /*
       * Offset the piece so its centroid lands on the spawn point.
       * originalPosition was already captured as (0,0,0) at construction, so
       * this only changes where the piece starts and snapping still works.
       */
      piece.position.set(
        spawnPoint.x - piece.centroid.x,
        spawnPoint.y - piece.centroid.y,
        0,
      );
    }

    return true;
  }

  /**
   * Assisted by Claude
   * Finds a random point where a circle of the given radius fits fully on
   * screen without touching the board or any placed circle. Tries purely
   * random points first, then falls back to checking every point of a fine
   * grid in random order, so a free spot is found whenever the grid has one.
   * @param {number} radius radius of the circle being placed
   * @param {{ x: number, y: number, radius: number }[]} placedCircles circles already placed
   * @param {number} halfWidth half the width of the visible viewport
   * @param {number} halfHeight half the height of the visible viewport
   * @param {number} boardRadius outer radius of the puzzle board, including its outline
   * @returns {THREE.Vector2 | null} the free point, or null if there is no room left
   */
  findFreeSpawnPoint(
    radius,
    placedCircles,
    halfWidth,
    halfHeight,
    boardRadius,
  ) {
    // Keep the whole circle on screen, not just its center
    const maxX = halfWidth - radius;
    const maxY = halfHeight - radius;

    if (maxX < 0 || maxY < 0) {
      return null;
    }

    // Purely random draws usually succeed quickly while the screen is still empty
    const maxRandomAttempts = 300;

    for (let attempt = 0; attempt < maxRandomAttempts; attempt++) {
      const x = THREE.MathUtils.randFloat(-maxX, maxX);
      const y = THREE.MathUtils.randFloat(-maxY, maxY);

      if (this.isSpotFree(x, y, radius, placedCircles, boardRadius)) {
        return new THREE.Vector2(x, y);
      }
    }

    /*
     * Random draws keep missing, so search every grid point in a random
     * order. Half the circle's radius is usually fine enough to find a gap
     * the circle fits in; a missed gap only costs one more zoom-out step,
     * never an overlap. The floor, 1/200th of the half-width, keeps the
     * step above zero so the grid loops always end.
     */
    const minimumGridStep = halfWidth / 200;
    const gridStep = Math.max(radius / 2, minimumGridStep);
    const gridPoints = [];

    for (let x = -maxX; x <= maxX; x += gridStep) {
      for (let y = -maxY; y <= maxY; y += gridStep) {
        gridPoints.push(new THREE.Vector2(x, y));
      }
    }

    shuffleInPlace(gridPoints);

    for (const gridPoint of gridPoints) {
      const isGridPointFree = this.isSpotFree(
        gridPoint.x,
        gridPoint.y,
        radius,
        placedCircles,
        boardRadius,
      );

      if (isGridPointFree) {
        return gridPoint;
      }
    }

    return null;
  }

  /**
   * Checks whether a circle at the given point stays clear of the board and
   * of every placed circle
   * @param {number} x the x coordinate of the circle's center
   * @param {number} y the y coordinate of the circle's center
   * @param {number} radius radius of the circle being checked
   * @param {{ x: number, y: number, radius: number }[]} placedCircles circles already placed
   * @param {number} boardRadius outer radius of the puzzle board, including its outline
   * @returns {boolean} true if the circle overlaps nothing
   */
  isSpotFree(x, y, radius, placedCircles, boardRadius) {
    const distanceToBoardCenter = Math.hypot(x, y);

    if (distanceToBoardCenter < boardRadius + radius) {
      return false;
    }

    for (const placedCircle of placedCircles) {
      const distanceBetweenCenters = Math.hypot(
        x - placedCircle.x,
        y - placedCircle.y,
      );

      if (distanceBetweenCenters < radius + placedCircle.radius) {
        return false;
      }
    }

    return true;
  }
}

/**
 * Orders puzzle pieces from the largest bounding circle to the smallest
 * @param {PuzzlePiece} firstPiece one of the two pieces being compared
 * @param {PuzzlePiece} secondPiece the other piece being compared
 * @returns {number} a negative number if firstPiece is larger and should come first
 */
function compareLargestFirst(firstPiece, secondPiece) {
  return secondPiece.boundingRadius - firstPiece.boundingRadius;
}

/**
 * Shuffles an array into a random order using the Fisher-Yates algorithm
 * @param {unknown[]} items the array to shuffle, modified in place
 */
function shuffleInPlace(items) {
  for (let index = items.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const item = items[index];
    items[index] = items[swapIndex];
    items[swapIndex] = item;
  }
}
