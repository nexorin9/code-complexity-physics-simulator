// TypeScript 静态分析器
// 使用 @typescript-eslint/parser 解析 AST，提取函数、类、接口、依赖关系

import * as tsParser from '@typescript-eslint/parser';
import { JavaScriptAnalyzer } from './javascript.js';
import { getBaseName, getRelativePath } from '../utils/fs.js';

/**
 * TypeScript 代码分析器
 * 继承 JavaScriptAnalyzer，扩展 TypeScript 特有语法支持
 */
export class TypeScriptAnalyzer extends JavaScriptAnalyzer {
  constructor(options = {}) {
    super();
    this.name = 'typescript-analyzer';
    this.options = options;
    this.functions = [];
    this.classes = [];
    this.interfaces = [];
    this.typeAliases = [];
    this.enums = [];
    this.imports = [];
    this.exports = [];
    this.symbols = {};
    this.dependencyGraph = {};
  }

  /**
   * 解析 TypeScript 文件
   * @param {string} filePath - 文件路径
   * @param {string} content - 文件内容
   * @returns {Object} AST 对象
   */
  parse(filePath, content) {
    try {
      return tsParser.parse(content, {
        sourceType: 'module',
        ecmaVersion: 'latest',
        loc: true,
        range: true,
        tokens: true,
        comment: true,
        tsx: filePath.endsWith('.tsx'),
        alwaysStrict: true,
        ecmaFeatures: {
          jsx: filePath.endsWith('.tsx')
        },
        classCanBeAbstract: true,
        enableThisTypeInClass: true,
      });
    } catch (error) {
      console.error(`解析文件失败: ${filePath}`, error.message);
      throw error;
    }
  }

  /**
   * 自定义 AST 遍历器，支持 TypeScript 特有节点类型
   * @param {Object} ast - AST 对象
   * @param {Object} handlers - 节点类型处理器
   */
  walk(ast, handlers) {
    this._walkNode(ast, null, handlers);
  }

  /**
   * 递归遍历 AST 节点
   * @param {Object} node - 当前节点
   * @param {Object|null} parent - 父节点
   * @param {Object} handlers - 节点处理器
   */
  _walkNode(node, parent, handlers) {
    if (!node || typeof node.type !== 'string') {
      return;
    }

    // 先调用特定类型的处理器
    if (handlers[node.type]) {
      handlers[node.type](node, parent);
    }

    // 遍历子节点
    for (const key in node) {
      if (key === 'type' || key === 'loc' || key === 'range' || key === 'parent') {
        continue;
      }
      const child = node[key];
      if (Array.isArray(child)) {
        for (const item of child) {
          if (item && typeof item.type === 'string') {
            this._walkNode(item, node, handlers);
          }
        }
      } else if (child && typeof child.type === 'string') {
        this._walkNode(child, node, handlers);
      }
    }
  }

  /**
   * 提取接口信息
   * @param {Object} node - AST 接口节点
   * @param {string} fileName - 文件名
   * @returns {Object|null} 接口信息
   */
  extractInterfaceInfo(node, fileName) {
    if (node.type !== 'TSInterfaceDeclaration') {
      return null;
    }

    const info = {
      type: 'interface',
      name: node.id?.name || 'anonymous',
      line: node.loc?.start?.line || 1,
      file: fileName,
      extends: [],
      properties: []
    };

    // 提取接口继承
    if (node.extends) {
      for (const ext of node.extends) {
        info.extends.push({
          name: this._getASTNodeId(ext),
          expression: this._getNodeText(ext)
        });
      }
    }

    // 提取接口属性
    if (node.body?.body) {
      for (const member of node.body.body) {
        if (member.type === 'TSPropertySignature') {
          info.properties.push({
            name: member.key?.name || member.key?.value || 'anonymous',
            optional: member.optional || false,
            readonly: member.readonly || false,
            type: this._getTypeText(member.typeAnnotation)
          });
        } else if (member.type === 'TSMethodSignature') {
          info.properties.push({
            name: member.key?.name || member.key?.value || 'anonymous',
            optional: member.optional || false,
            readonly: member.readonly || false,
            type: 'method',
            parameters: member.parameters?.map(p => p.name?.name || 'anonymous') || [],
            returnType: this._getTypeText(member.typeAnnotation)
          });
        }
      }
    }

    return info;
  }

  /**
   * 提取类型别名信息
   * @param {Object} node - AST 类型别名节点
   * @param {string} fileName - 文件名
   * @returns {Object|null} 类型别名信息
   */
  extractTypeAliasInfo(node, fileName) {
    if (node.type !== 'TSTypeAliasDeclaration') {
      return null;
    }

    return {
      type: 'type-alias',
      name: node.id?.name || 'anonymous',
      line: node.loc?.start?.line || 1,
      file: fileName,
      typeAnnotation: this._getTypeText(node.typeAnnotation)
    };
  }

  /**
   * 提取枚举信息
   * @param {Object} node - AST 枚举节点
   * @param {string} fileName - 文件名
   * @returns {Object|null} 枚举信息
   */
  extractEnumInfo(node, fileName) {
    if (node.type !== 'TSEnumDeclaration') {
      return null;
    }

    const members = [];
    if (node.members) {
      for (const member of node.members) {
        members.push({
          name: member.id?.name || member.id?.value,
          value: member.initializer?.value,
          computed: member.initializer?.type === 'BinaryExpression'
        });
      }
    }

    return {
      type: 'enum',
      name: node.id?.name || 'anonymous',
      line: node.loc?.start?.line || 1,
      file: fileName,
      members: members
    };
  }

  /**
   * 获取节点文本表示
   * @param {Object} node - AST 节点
   * @returns {string} 节点文本
   */
  _getNodeText(node) {
    if (!node) return '';
    if (node.name) return node.name;
    if (node.value !== undefined) return String(node.value);
    if (node.property && node.object) {
      return `${this._getNodeText(node.object)}.${this._getNodeText(node.property)}`;
    }
    if (node.elements) {
      return `[${node.elements.map(e => this._getNodeText(e)).join(', ')}]`;
    }
    return JSON.stringify(node);
  }

  /**
   * 获取类型文本
   * @param {Object} typeNode - 类型 AST 节点
   * @returns {string} 类型文本
   */
  _getTypeText(typeNode) {
    if (!typeNode) return 'any';

    switch (typeNode.type) {
      case 'TSTypeReference':
        return this._getNodeText(typeNode.typeName);
      case 'TSUnionType':
        return typeNode.types.map(t => this._getTypeText(t)).join(' | ');
      case 'TSIntersectionType':
        return typeNode.types.map(t => this._getTypeText(t)).join(' & ');
      case 'TSArrayType':
        return `${this._getTypeText(typeNode.elementType)}[]`;
      case 'TSTupleType':
        return `[${typeNode.elements.map(e => this._getTypeText(e)).join(', ')}]`;
      case 'TSTypeOperator':
        return `${typeNode.operator} ${this._getTypeText(typeNode.typeAnnotation)}`;
      case 'TSLiteralType':
        return String(typeNode.literal?.value ?? typeNode.literal?.raw ?? '');
      case 'TSFunctionType':
        return `(${typeNode.parameters?.map(p => p.name?.name).join(', ')}) => ${this._getTypeText(typeNode.typeAnnotation)}`;
      case 'TSConstructorType':
        return `new (${typeNode.parameters?.map(p => p.name?.name).join(', ')}) => ${this._getTypeText(typeNode.typeAnnotation)}`;
      case 'TSKeywordType':
        return typeNode.kind || 'any';
      case 'TSThisType':
        return 'this';
      default:
        return JSON.stringify(typeNode).substring(0, 50);
    }
  }

  /**
   * 从 AST 节点获取 ID
   * @param {Object} node - AST 节点
   * @returns {string|null} 节点 ID
   */
  _getASTNodeId(node) {
    if (!node) return null;
    if (node.name) return node.name;
    if (node.property?.name) return node.property.name;
    if (node.object?.name) return node.object.name;
    return null;
  }

  /**
   * 分析 TypeScript 文件
   * @param {string} filePath - 文件路径
   * @param {string} content - 文件内容
   * @returns {Object} 分析结果
   */
  analyzeFile(filePath, content) {
    const fileName = getRelativePath(filePath, this.options.baseDir || process.cwd());
    const result = {
      filePath,
      fileName,
      functions: [],
      classes: [],
      interfaces: [],
      typeAliases: [],
      enums: [],
      imports: [],
      exports: [],
      errors: []
    };

    try {
      const ast = this.parse(filePath, content);

      // 定义 AST 节点处理器
      const handlers = {
        // 函数声明
        FunctionDeclaration: (node) => {
          const funcInfo = this._extractFunctionInfo(node, fileName);
          result.functions.push(funcInfo);
          this.functions.push(funcInfo);

          if (node.id?.name) {
            if (!this.symbols[node.id.name]) {
              this.symbols[node.id.name] = [];
            }
            this.symbols[node.id.name].push({
              type: 'function',
              file: fileName,
              line: funcInfo.line,
              name: node.id.name
            });
          }
        },

        // 类声明
        ClassDeclaration: (node) => {
          const classInfo = this._extractClassInfo(node, fileName);
          result.classes.push(classInfo);
          this.classes.push(classInfo);

          if (node.id?.name) {
            if (!this.symbols[node.id.name]) {
              this.symbols[node.id.name] = [];
            }
            this.symbols[node.id.name].push({
              type: 'class',
              file: fileName,
              line: classInfo.line,
              name: node.id.name
            });
          }
        },

        // 接口声明
        TSInterfaceDeclaration: (node) => {
          const interfaceInfo = this.extractInterfaceInfo(node, fileName);
          if (interfaceInfo) {
            result.interfaces.push(interfaceInfo);
            this.interfaces.push(interfaceInfo);

            if (node.id?.name) {
              if (!this.symbols[node.id.name]) {
                this.symbols[node.id.name] = [];
              }
              this.symbols[node.id.name].push({
                type: 'interface',
                file: fileName,
                line: interfaceInfo.line,
                name: node.id.name
              });
            }
          }
        },

        // 类型别名声明
        TSTypeAliasDeclaration: (node) => {
          const typeAliasInfo = this.extractTypeAliasInfo(node, fileName);
          if (typeAliasInfo) {
            result.typeAliases.push(typeAliasInfo);
            this.typeAliases.push(typeAliasInfo);

            if (node.id?.name) {
              if (!this.symbols[node.id.name]) {
                this.symbols[node.id.name] = [];
              }
              this.symbols[node.id.name].push({
                type: 'type-alias',
                file: fileName,
                line: typeAliasInfo.line,
                name: node.id.name
              });
            }
          }
        },

        // 枚举声明
        TSEnumDeclaration: (node) => {
          const enumInfo = this.extractEnumInfo(node, fileName);
          if (enumInfo) {
            result.enums.push(enumInfo);
            this.enums.push(enumInfo);

            if (node.id?.name) {
              if (!this.symbols[node.id.name]) {
                this.symbols[node.id.name] = [];
              }
              this.symbols[node.id.name].push({
                type: 'enum',
                file: fileName,
                line: enumInfo.line,
                name: node.id.name
              });
            }
          }
        },

        // 导入声明
        ImportDeclaration: (node) => {
          const importInfo = this._extractImportInfo(node, fileName);
          if (importInfo) {
            result.imports.push(importInfo);
            this.imports.push(importInfo);
            this._addDependency(fileName, importInfo.source);
          }
        },

        // 默认导出
        ExportDefaultDeclaration: (node) => {
          const exportInfo = {
            type: 'export-default',
            line: node.loc?.start?.line || 1,
            file: fileName
          };
          if (node.declaration?.id?.name) {
            exportInfo.exported = [{ type: node.declaration.type, name: node.declaration.id.name }];
          }
          result.exports.push(exportInfo);
          this.exports.push(exportInfo);
        },

        // 具名导出
        ExportNamedDeclaration: (node) => {
          // 导出变量/函数/类
          if (node.declaration) {
            if (node.declaration.type === 'VariableDeclaration') {
              for (const decl of node.declaration.declarations) {
                result.exports.push({
                  type: 'export',
                  kind: 'var',
                  name: decl.id?.name,
                  line: node.loc?.start?.line || 1,
                  file: fileName
                });
                this.exports.push({
                  type: 'export',
                  kind: 'var',
                  name: decl.id?.name,
                  line: node.loc?.start?.line || 1,
                  file: fileName
                });
              }
            } else if (node.declaration.type === 'FunctionDeclaration') {
              result.exports.push({
                type: 'export',
                kind: 'function',
                name: node.declaration.id?.name,
                line: node.loc?.start?.line || 1,
                file: fileName
              });
              this.exports.push({
                type: 'export',
                kind: 'function',
                name: node.declaration.id?.name,
                line: node.loc?.start?.line || 1,
                file: fileName
              });
            } else if (node.declaration.type === 'ClassDeclaration') {
              result.exports.push({
                type: 'export',
                kind: 'class',
                name: node.declaration.id?.name,
                line: node.loc?.start?.line || 1,
                file: fileName
              });
              this.exports.push({
                type: 'export',
                kind: 'class',
                name: node.declaration.id?.name,
                line: node.loc?.start?.line || 1,
                file: fileName
              });
            }
          }

          // 导出类型（接口、类型别名）
          if (node.declaration?.type === 'TSTypeAliasDeclaration') {
            result.exports.push({
              type: 'export-type',
              kind: 'type-alias',
              name: node.declaration.id?.name,
              line: node.loc?.start?.line || 1,
              file: fileName
            });
          }

          // re-export
          if (node.specifiers) {
            for (const spec of node.specifiers) {
              result.exports.push({
                type: 're-export',
                local: spec.local?.name || null,
                exported: spec.exported?.name || null,
                line: node.loc?.start?.line || 1,
                file: fileName
              });
            }
          }
        },

        // 导出所有
        ExportAllDeclaration: (node) => {
          result.exports.push({
            type: 'export-all',
            source: node.source?.value,
            line: node.loc?.start?.line || 1,
            file: fileName
          });
          this.exports.push({
            type: 'export-all',
            source: node.source?.value,
            line: node.loc?.start?.line || 1,
            file: fileName
          });
        }
      };

      // 遍历 AST
      this.walk(ast, handlers);

      // 统计信息
      result.ast = {
        lineCount: content.split('\n').length,
        tokenCount: ast.body.length,
        functionCount: result.functions.length,
        classCount: result.classes.length,
        interfaceCount: result.interfaces.length,
        typeAliasCount: result.typeAliases.length,
        enumCount: result.enums.length
      };

    } catch (error) {
      result.errors.push({
        message: error.message,
        line: error.lineNumber || 1
      });
      console.error(`解析文件失败: ${filePath}`, error.message);
    }

    return result;
  }

  /**
   * 提取函数信息（复用 JS 分析器逻辑）
   * @param {Object} node - AST 函数节点
   * @param {string} fileName - 文件名
   * @returns {Object} 函数信息
   */
  _extractFunctionInfo(node, fileName) {
    const info = {
      type: 'function',
      name: node.id?.name || 'anonymous',
      line: node.loc?.start?.line || 1,
      file: fileName,
      parameters: node.params?.map(p => p.name || 'anonymous') || [],
      bodyLength: node.body?.body?.length || 0,
      isAsync: node.async || false,
      isGenerator: node.generator || false,
      isArrow: node.type === 'ArrowFunctionExpression'
    };

    if (node.body && node.loc) {
      info.lineCount = node.loc.end.line - node.loc.start.line;
    }

    return info;
  }

  /**
   * 提取类信息（复用 JS 分析器逻辑）
   * @param {Object} node - AST 类节点
   * @param {string} fileName - 文件名
   * @returns {Object} 类信息
   */
  _extractClassInfo(node, fileName) {
    const info = {
      type: 'class',
      name: node.id?.name || 'anonymous',
      line: node.loc?.start?.line || 1,
      file: fileName,
      extends: node.superClass?.name || null,
      implements: [],
      methods: []
    };

    // 提取 implements
    if (node.implements) {
      for (const impl of node.implements) {
        info.implements.push({
          name: impl.expression?.name || impl.expression?.value,
          typeParameters: impl.typeParameters?.params?.map(p => p.name) || []
        });
      }
    }

    // 提取类方法
    if (node.body?.body) {
      for (const member of node.body.body) {
        if (member.type === 'MethodDefinition' || member.type === 'ClassMethod') {
          info.methods.push({
            name: member.key?.name || (member.key?.value && String(member.key.value)) || 'anonymous',
            type: member.kind || 'method',
            static: member.static || false,
            abstract: member.abstract || false,
            readonly: member.readonly || false,
            line: member.loc?.start?.line || 1
          });
        } else if (member.type === 'TSAbstractMethodDefinition') {
          info.methods.push({
            name: member.key?.name || (member.key?.value && String(member.key.value)) || 'anonymous',
            type: member.kind || 'method',
            static: member.static || false,
            abstract: true,
            readonly: member.readonly || false,
            line: member.loc?.start?.line || 1
          });
        } else if (member.type === 'PropertyDefinition') {
          info.methods.push({
            name: member.key?.name || (member.key?.value && String(member.key.value)) || 'anonymous',
            type: 'property',
            static: member.static || false,
            abstract: member.abstract || false,
            readonly: member.readonly || false,
            line: member.loc?.start?.line || 1
          });
        }
      }
    }

    return info;
  }

  /**
   * 提取 import 信息（复用 JS 分析器逻辑）
   * @param {Object} node - AST import 节点
   * @param {string} fileName - 文件名
   * @returns {Object|null} import 信息
   */
  _extractImportInfo(node, fileName) {
    if (node.source?.value) {
      const specifiers = [];
      if (node.specifiers) {
        for (const spec of node.specifiers) {
          specifiers.push({
            type: spec.type,
            imported: spec.imported?.name || null,
            local: spec.local?.name || null
          });
        }
      }
      return {
        type: 'import',
        source: node.source.value,
        specifiers: specifiers,
        line: node.loc?.start?.line || 1,
        file: fileName
      };
    }
    return null;
  }

  /**
   * 分析 TypeScript/JavaScript 文件（根据扩展名自动选择解析器）
   * @param {string} filePath - 文件路径
   * @param {string} content - 文件内容
   * @returns {Object} 分析结果
   */
  static analyze(filePath, content) {
    const analyzer = new TypeScriptAnalyzer();
    return analyzer.analyzeFile(filePath, content);
  }

  /**
   * 分析单个文件
   * @param {string} filePath - 文件路径
   * @returns {Promise<Object>} 分析结果
   */
  async analyzeFileAsync(filePath) {
    const { readFile } = await import('fs/promises');
    const content = await readFile(filePath, 'utf-8');
    return this.analyzeFile(filePath, content);
  }

  /**
   * 分析目录中的所有 TypeScript/JavaScript 文件
   * @param {string} dir - 目录路径
   * @param {Object} options - 选项
   * @returns {Promise<Object>} 分析结果
   */
  async analyzeDirectory(dir, options = {}) {
    const { scanFiles } = await import('../utils/fs.js');
    // 支持 .ts, .tsx, .js, .jsx 文件
    const extensions = options.extensions || ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
    const files = await scanFiles(dir, extensions);
    return this.analyze(files);
  }
}

// 导出默认分析器
export const TypeScriptAnalyzerDefault = TypeScriptAnalyzer;
