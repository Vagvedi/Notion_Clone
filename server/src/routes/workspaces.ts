import express from 'express';
import { body, validationResult } from 'express-validator';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// All workspace routes require authentication
router.use(authenticateToken);

/**
 * GET /api/workspaces
 * Get all workspaces for the authenticated user
 */
router.get('/', async (req, res, next) => {
  try {
    const workspaces = await prisma.workspace.findMany({
      where: {
        members: {
          some: {
            userId: req.userId!,
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
              },
            },
          },
        },
        pages: {
          where: {
            parentId: null, // Only root pages
          },
          orderBy: {
            order: 'asc',
          },
        },
        _count: {
          select: {
            pages: true,
            members: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    res.json({
      success: true,
      data: { workspaces },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/workspaces/:id
 * Get a single workspace by ID
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const workspace = await prisma.workspace.findFirst({
      where: {
        id,
        members: {
          some: {
            userId: req.userId!,
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
              },
            },
          },
        },
        pages: {
          where: {
            parentId: null,
          },
          orderBy: {
            order: 'asc',
          },
          include: {
            _count: {
              select: {
                children: true,
              },
            },
          },
        },
      },
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: 'Workspace not found',
      });
    }

    res.json({
      success: true,
      data: { workspace },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/workspaces
 * Create a new workspace
 */
router.post(
  '/',
  [
    body('name').trim().isLength({ min: 1, max: 255 }),
    body('description').optional().trim(),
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

      const { name, description, icon } = req.body;

      // Create workspace with owner membership
      const workspace = await prisma.workspace.create({
        data: {
          name,
          description: description || null,
          icon: icon || null,
          members: {
            create: {
              userId: req.userId!,
              role: 'OWNER',
            },
          },
        },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  name: true,
                  avatar: true,
                },
              },
            },
          },
        },
      });

      res.status(201).json({
        success: true,
        data: { workspace },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PUT /api/workspaces/:id
 * Update workspace (requires OWNER or EDITOR role)
 */
router.put(
  '/:id',
  [
    body('name').optional().trim().isLength({ min: 1, max: 255 }),
    body('description').optional().trim(),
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

      const { id } = req.params;
      const { name, description, icon } = req.body;

      // Check workspace access and permission
      const membership = await prisma.workspaceMember.findUnique({
        where: {
          userId_workspaceId: {
            userId: req.userId!,
            workspaceId: id,
          },
        },
      });

      if (!membership || !['OWNER', 'EDITOR'].includes(membership.role)) {
        return res.status(403).json({
          success: false,
          error: 'Insufficient permissions to update workspace',
        });
      }

      const updateData: any = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (icon !== undefined) updateData.icon = icon;

      const workspace = await prisma.workspace.update({
        where: { id },
        data: updateData,
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  name: true,
                  avatar: true,
                },
              },
            },
          },
        },
      });

      res.json({
        success: true,
        data: { workspace },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/workspaces/:id
 * Delete workspace (requires OWNER role)
 */
router.delete(
  '/:id',
  async (req, res, next) => {
    try {
      const { id } = req.params;

      // Check workspace access and permission (requires OWNER)
      const membership = await prisma.workspaceMember.findUnique({
        where: {
          userId_workspaceId: {
            userId: req.userId!,
            workspaceId: id,
          },
        },
      });

      if (!membership || membership.role !== 'OWNER') {
        return res.status(403).json({
          success: false,
          error: 'Only workspace owners can delete workspaces',
        });
      }

      await prisma.workspace.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Workspace deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
