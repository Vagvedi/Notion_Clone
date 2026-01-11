import express from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// All block routes require authentication
router.use(authenticateToken);

/**
 * POST /api/blocks
 * Create a new block
 */
router.post(
  '/',
  [
    body('pageId').notEmpty(),
    body('type').notEmpty(),
    body('content').isObject(),
    body('order').optional().isInt(),
    body('parentId').optional(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { pageId, type, content, order, parentId } = req.body;

      // Verify page exists and user has permission
      const page = await prisma.page.findFirst({
        where: {
          id: pageId,
          workspace: {
            members: {
              some: {
                userId: req.userId!,
                role: {
                  in: ['OWNER', 'EDITOR'],
                },
              },
            },
          },
        },
      });

      if (!page) {
        return res.status(404).json({
          success: false,
          error: 'Page not found or insufficient permissions',
        });
      }

      // If parentId is provided, verify it exists on the same page
      if (parentId) {
        const parentBlock = await prisma.block.findFirst({
          where: {
            id: parentId,
            pageId,
          },
        });

        if (!parentBlock) {
          return res.status(400).json({
            success: false,
            error: 'Parent block not found',
          });
        }
      }

      // Get the highest order for blocks at this level
      const maxOrder = await prisma.block.findFirst({
        where: {
          pageId,
          parentId: parentId || null,
        },
        orderBy: {
          order: 'desc',
        },
        select: {
          order: true,
        },
      });

      const newOrder = order !== undefined ? order : (maxOrder?.order || -1) + 1;

      // Create block
      const block = await prisma.block.create({
        data: {
          pageId,
          type,
          content,
          order: newOrder,
          parentId: parentId || null,
        },
        include: {
          children: {
            orderBy: {
              order: 'asc',
            },
          },
        },
      });

      res.status(201).json({
        success: true,
        data: { block },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PUT /api/blocks/:id
 * Update a block
 */
router.put(
  '/:id',
  [
    body('content').optional().isObject(),
    body('type').optional().notEmpty(),
    body('order').optional().isInt(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { id } = req.params;
      const { content, type, order } = req.body;

      // Verify block exists and user has permission
      const existingBlock = await prisma.block.findFirst({
        where: {
          id,
          page: {
            workspace: {
              members: {
                some: {
                  userId: req.userId!,
                  role: {
                    in: ['OWNER', 'EDITOR'],
                  },
                },
              },
            },
          },
        },
      });

      if (!existingBlock) {
        return res.status(404).json({
          success: false,
          error: 'Block not found or insufficient permissions',
        });
      }

      const updateData: any = {};
      if (content !== undefined) updateData.content = content;
      if (type !== undefined) updateData.type = type;
      if (order !== undefined) updateData.order = order;

      const block = await prisma.block.update({
        where: { id },
        data: updateData,
        include: {
          children: {
            orderBy: {
              order: 'asc',
            },
          },
        },
      });

      res.json({
        success: true,
        data: { block },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/blocks/:id
 * Delete a block (cascades to children)
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify block exists and user has permission
    const block = await prisma.block.findFirst({
      where: {
        id,
        page: {
          workspace: {
            members: {
              some: {
                userId: req.userId!,
                role: {
                  in: ['OWNER', 'EDITOR'],
                },
              },
            },
          },
        },
      },
    });

    if (!block) {
      return res.status(404).json({
        success: false,
        error: 'Block not found or insufficient permissions',
      });
    }

    // Delete block (cascades to children via Prisma schema)
    await prisma.block.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Block deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/blocks/batch
 * Batch update blocks (for reordering, etc.)
 */
router.post(
  '/batch',
  [
    body('updates').isArray(),
    body('updates.*.id').notEmpty(),
    body('updates.*.order').optional().isInt(),
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { updates } = req.body;

      // Verify all blocks belong to pages the user can edit
      const blockIds = updates.map((u: any) => u.id);
      const blocks = await prisma.block.findMany({
        where: {
          id: {
            in: blockIds,
          },
          page: {
            workspace: {
              members: {
                some: {
                  userId: req.userId!,
                  role: {
                    in: ['OWNER', 'EDITOR'],
                  },
                },
              },
            },
          },
        },
      });

      if (blocks.length !== blockIds.length) {
        return res.status(403).json({
          success: false,
          error: 'Some blocks not found or insufficient permissions',
        });
      }

      // Update blocks in transaction
      const results = await prisma.$transaction(
        updates.map((update: any) =>
          prisma.block.update({
            where: { id: update.id },
            data: {
              order: update.order,
              ...(update.content !== undefined && { content: update.content }),
            },
          })
        )
      );

      res.json({
        success: true,
        data: { blocks: results },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
