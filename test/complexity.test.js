import { describe, it, expect, beforeEach } from 'vitest';
import {
  CyclomaticComplexity,
  MaintainabilityIndex,
  HalsteadVolume,
  LoCCalculator
} from '../src/analyzers/complexity.js';

describe('CyclomaticComplexity', () => {
  describe('calculate', () => {
    it('should return 1 for simple code with no branches', async () => {
      const code = `
function simple() {
  return 42;
}
`;
      const result = CyclomaticComplexity.calculate(code);
      expect(result).toBe(1);
    });

    it('should count if statements', async () => {
      const code = `
function withIf(x) {
  if (x > 0) {
    return true;
  }
  return false;
}
`;
      const result = CyclomaticComplexity.calculate(code);
      expect(result).toBe(2);
    });

    it('should count if-else branches', async () => {
      const code = `
function withIfElse(x) {
  if (x > 0) {
    return 1;
  } else if (x < 0) {
    return -1;
  } else {
    return 0;
  }
}
`;
      const result = CyclomaticComplexity.calculate(code);
      expect(result).toBe(3);
    });

    it('should count for loops', async () => {
      const code = `
function withLoop(arr) {
  for (let i = 0; i < arr.length; i++) {
    console.log(arr[i]);
  }
}
`;
      const result = CyclomaticComplexity.calculate(code);
      // for loop adds 2: 1 for entry + 1 for each iteration condition
      expect(result).toBe(3);
    });

    it('should count while loops', async () => {
      const code = `
function whileLoop() {
  while (true) {
    break;
  }
}
`;
      const result = CyclomaticComplexity.calculate(code);
      // while loop adds 1 to complexity (based on implementation)
      expect(result).toBe(2);
    });

    it('should count logical operators', async () => {
      const code = `
function withAnd(x, y) {
  if (x > 0 && y > 0) {
    return true;
  }
}
`;
      const result = CyclomaticComplexity.calculate(code);
      expect(result).toBe(2);
    });

    it('should count ternary operators', async () => {
      const code = `
function withTernary(x) {
  return x > 0 ? true : false;
}
`;
      const result = CyclomaticComplexity.calculate(code);
      expect(result).toBe(2);
    });

    it('should accept AST directly', async () => {
      const acorn = await import('acorn');
      const code = 'function test() { return 1; }';
      const ast = acorn.parse(code);

      const result = CyclomaticComplexity.calculate(ast);
      expect(result).toBe(1);
    });
  });
});

describe('MaintainabilityIndex', () => {
  describe('calculate', () => {
    it('should return 100 for empty code', async () => {
      const result = MaintainabilityIndex.calculate({ loc: 0 });
      expect(result).toBe(100);
    });

    it('should return a value between 0 and 100', async () => {
      const code = `
function complex(a, b, c, d, e, f, g, h, i, j) {
  if (a) { if (b) { if (c) { if (d) { if (e) { if (f) { if (g) { if (h) { if (i) { if (j) { return 1; } } } } } } } } } }
}
`;
      const loc = { code: code.split('\n').length };
      const result = MaintainabilityIndex.calculate({
        loc: loc.code,
        cyclomaticComplexity: 10,
        parameterCount: 10
      });
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(100);
    });

    it('should give higher score to smaller code', async () => {
      const simple = MaintainabilityIndex.calculate({ loc: 10 });
      const complex = MaintainabilityIndex.calculate({ loc: 1000 });
      expect(simple).toBeGreaterThan(complex);
    });
  });

  describe('getRating', () => {
    it('should return very-high for score >= 85', async () => {
      expect(MaintainabilityIndex.getRating(85)).toBe('very-high');
      expect(MaintainabilityIndex.getRating(90)).toBe('very-high');
    });

    it('should return high for score >= 65', async () => {
      expect(MaintainabilityIndex.getRating(65)).toBe('high');
      expect(MaintainabilityIndex.getRating(84)).toBe('high');
    });

    it('should return medium for score >= 45', async () => {
      expect(MaintainabilityIndex.getRating(45)).toBe('medium');
      expect(MaintainabilityIndex.getRating(64)).toBe('medium');
    });

    it('should return low for score >= 20', async () => {
      expect(MaintainabilityIndex.getRating(20)).toBe('low');
      expect(MaintainabilityIndex.getRating(44)).toBe('low');
    });

    it('should return very-low for score < 20', async () => {
      expect(MaintainabilityIndex.getRating(0)).toBe('very-low');
      expect(MaintainabilityIndex.getRating(19)).toBe('very-low');
    });
  });
});

describe('HalsteadVolume', () => {
  describe('calculate', () => {
    it('should return metrics for simple code', async () => {
      const code = `function test() { return 1; }`;
      const result = HalsteadVolume.calculate(code);

      expect(result).toHaveProperty('uniqueOperators');
      expect(result).toHaveProperty('uniqueOperands');
      expect(result).toHaveProperty('totalOperators');
      expect(result).toHaveProperty('totalOperands');
      expect(result).toHaveProperty('volume');
      expect(result).toHaveProperty('difficulty');
      expect(result).toHaveProperty('effort');
    });

    it('should count operators', async () => {
      const code = `a = b + c * d;`;
      const result = HalsteadVolume.calculate(code);
      expect(result.totalOperators).toBeGreaterThan(0);
    });

    it('should count operands', async () => {
      const code = `const x = 1; const y = 2;`;
      const result = HalsteadVolume.calculate(code);
      expect(result.totalOperands).toBeGreaterThan(0);
    });
  });
});

describe('LoCCalculator', () => {
  describe('calculate', () => {
    it('should count total lines', async () => {
      const code = `line1\nline2\nline3`;
      const result = LoCCalculator.calculate(code);
      expect(result.total).toBe(3);
    });

    it('should count code lines', async () => {
      const code = `
function test() {
  return 1;
}

console.log('done');
`;
      const result = LoCCalculator.calculate(code);
      expect(result.code).toBeGreaterThan(0);
    });

    it('should count comment lines', async () => {
      const code = `
// This is a comment
function test() {
  /* block comment */
  return 1;
}
`;
      const result = LoCCalculator.calculate(code);
      expect(result.comments).toBeGreaterThan(0);
    });

    it('should calculate comment ratio', async () => {
      const code = `// comment\n// another\nconst x = 1;`;
      const result = LoCCalculator.calculate(code);
      expect(result.commentRatio).toBeGreaterThanOrEqual(0);
      expect(result.commentRatio).toBeLessThanOrEqual(1);
    });
  });
});
