import express from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireWorkspaceRole } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// All page routes require authentication
router.use(authenticateToken);

/**
 * GET /api/pages/:id
 * Get a single page with its blocks
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify user has access to this page's workspace
    const page = await prisma.page.findFirst({
      where: {
        id,
        workspace: {
          members: {
            some: {
              userId: req.userId!,
            },
          },
        },
      },
      include: {
        workspace: true,
        parent: {
          select: {
            id: true,
            title: true,
          },
        },
        children: {
          orderBy: {
            order: 'asc',
          },
          select: {
            id: true,
            title: true,
            icon: true,
            order: true,
            _count: {
              select: {
                children: true,
              },
            },
          },
        },
        blocks: {
          orderBy: {
            order: 'asc',
          },
          include: {
            children: {
              orderBy: {
                order: 'asc',
              },
            },
          },
        },
      },
    });

    if (!page) {
      return res.status(404).json({
        success: false,
        error: 'Page not found',
      });
    }

    res.json({
      success: true,
      data: { page },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/pages
 * Create a new page
 */
router.post(
  '/',
  [
    body('title').trim().isLength({ min: 1, max: 255 }),
    body('workspaceId').notEmpty(),
    body('parentId').optional(),
    body('icon').optional().trim(),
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

      const { title, workspaceId, parentId, icon } = req.body;

      // Verify workspace access and permission (requires EDITOR or OWNER)
      const membership = await prisma.workspaceMember.findUnique({
        where: {
          userId_workspaceId: {
            userId: req.userId!,
            workspaceId,
          },
        },
      });

      if (!membership || !['OWNER', 'EDITOR'].includes(membership.role)) {
        return res.status(403).json({
          success: false,
          error: 'Insufficient permissions to create pages',
        });
      }

      // If parentId is provided, verify it exists and is in the same workspace
      if (parentId) {
        const parent = await prisma.page.findFirst({
          where: {
            id: parentId,
            workspaceId,
          },
        });

        if (!parent) {
          return res.status(400).json({
            success: false,
            error: 'Parent page not found',
          });
        }
      }

      // Get the highest order for pages at this level
      const maxOrder = await prisma.page.findFirst({
        where: {
          workspaceId,
          parentId: parentId || null,
        },
        orderBy: {
          order: 'desc',
        },
        select: {
          order: true,
        },
      });

      const newOrder = (maxOrder?.order || -1) + 1;

      // Create page
      const page = await prisma.page.create({
        data: {
          title,
          workspaceId,
          parentId: parentId || null,
          userId: req.userId!,
          icon: icon || null,
          order: newOrder,
        },
        include: {
          parent: {
            select: {
              id: true,
              title: true,
            },
          },
          children: {
            orderBy: {
              order: 'asc',
            },
          },
          blocks: true,
        },
      });

      res.status(201).json({
        success: true,
        data: { page },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PUT /api/pages/:id
 * Update a page
 */
router.put(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 1, max: 255 }),
    body('icon').optional().trim(),
    body('cover').optional().trim(),
    body('parentId').optional(),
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
      const { title, icon, cover, parentId, order } = req.body;

      // Verify page exists and user has permission
      const existingPage = await prisma.page.findFirst({
        where: {
          id,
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

      if (!existingPage) {
        return res.status(404).json({
          success: false,
          error: 'Page not found or insufficient permissions',
        });
      }

      // If parentId is being changed, verify the new parent exists
      if (parentId !== undefined && parentId !== existingPage.parentId) {
        if (parentId) {
          const newParent = await prisma.page.findFirst({
            where: {
              id: parentId,
              workspaceId: existingPage.workspaceId,
            },
          });

          if (!newParent) {
            return res.status(400).json({
              success: false,
              error: 'Parent page not found',
            });
          }

          // Prevent circular references (parent cannot be a descendant)
          const isDescendant = await prisma.page.findFirst({
            where: {
              id: parentId,
              parent: {
                id: id,
              },
            },
          });

          if (isDescendant) {
            return res.status(400).json({
              success: false,
              error: 'Cannot move page to its own descendant',
            });
          }
        }
      }

      const updateData: any = {};
      if (title !== undefined) updateData.title = title;
      if (icon !== undefined) updateData.icon = icon;
      if (cover !== undefined) updateData.cover = cover;
      if (parentId !== undefined) updateData.parentId = parentId || null;
      if (order !== undefined) updateData.order = order;

      const page = await prisma.page.update({
        where: { id },
        data: updateData,
        include: {
          parent: {
            select: {
              id: true,
              title: true,
            },
          },
          children: {
            orderBy: {
              order: 'asc',
            },
          },
          blocks: {
            orderBy: {
              order: 'asc',
            },
          },
        },
      });

      res.json({
        success: true,
        data: { page },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/pages/:id
 * Delete a page (cascades to children)
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify page exists and user has permission
    const page = await prisma.page.findFirst({
      where: {
        id,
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

    // Delete page (cascades to children and blocks via Prisma schema)
    await prisma.page.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Page deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

export default router;
