/**
 * Represents the snake in the game
 */
export class Snake {
  /**
     * @param {number} initialX - Initial X position
     * @param {number} initialY - Initial Y position
     * @param {number} initialLength - Initial snake length
     */
  constructor (initialX, initialY, initialLength = 3) {
    this.segments = Array.from({ length: initialLength }, (_, i) => ({
      x: initialX - i,
      y: initialY
    }));
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
  }

  /**
     * Moves the snake in current direction
     * @returns {Object} New head position
     */
  move = () => {
    // Update direction
    this.direction = { ...this.nextDirection };

    // Calculate new head position
    const newHead = {
      x: this.segments[0].x + this.direction.x,
      y: this.segments[0].y + this.direction.y
    };

    // Insert new head at the beginning
    this.segments.unshift(newHead);

    // Remove last segment (unless growing)
    this.segments.pop();

    return newHead;
  };

  /**
     * Changes snake direction
     * @param {Object} newDirection - New direction {x, y}
     */
  setDirection = (newDirection) => {
    // Prevent snake from going in opposite direction
    if (this.direction.x + newDirection.x === 0 &&
            this.direction.y + newDirection.y === 0) {
      return;
    }
    this.nextDirection = newDirection;
  };

  /**
     * Makes the snake grow by adding a segment
     */
  grow = () => {
    // Duplicate last segment
    const lastSegment = this.segments[this.segments.length - 1];
    this.segments.push({ ...lastSegment });
  };

  /**
     * Checks if snake has collided with itself
     * @returns {boolean}
     */
  hasCollidedWithSelf = () => {
    const head = this.segments[0];
    return this.segments.slice(1).some(segment =>
      segment.x === head.x && segment.y === head.y
    );
  };

  /**
     * Gets all snake segments
     * @returns {Array} Array of segments
     */
  getSegments = () => this.segments;

  /**
     * Gets head position
     * @returns {Object} Head position {x, y}
     */
  getHead = () => this.segments[0];
}
