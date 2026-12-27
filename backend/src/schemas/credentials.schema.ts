import { z } from 'zod';
import { Types } from 'mongoose';

const objectIdSchema = z
  .string()
  .refine((val) => Types.ObjectId.isValid(val), { message: 'Invalid credential ID' });

export const credentialIdParamSchema = z.object({
  id: objectIdSchema,
});

const credentialPayloadSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('BEARER_TOKEN'),
    data: z.object({
      token: z.string().min(1, 'Token is required'),
    }),
  }),
  z.object({
    type: z.literal('API_KEY'),
    data: z.object({
      headerName: z.string().min(1).default('X-API-Key'),
      apiKey: z.string().min(1, 'API key is required'),
    }),
  }),
  z.object({
    type: z.literal('BASIC_AUTH'),
    data: z.object({
      username: z.string().min(1, 'Username is required'),
      password: z.string().min(1, 'Password is required'),
    }),
  }),
  z.object({
    type: z.literal('CUSTOM_HEADER'),
    data: z.object({
      headerName: z.string().min(1, 'Header name is required'),
      value: z.string().min(1, 'Header value is required'),
    }),
  }),
]);

export const createCredentialSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(100),
  })
  .and(credentialPayloadSchema);

export const updateCredentialSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    data: z.record(z.string(), z.string().min(1)).optional(),
  })
  .refine((body) => body.name !== undefined || body.data !== undefined, {
    message: 'Provide at least name or data to update',
  });

export type CredentialIdParam = z.infer<typeof credentialIdParamSchema>;
export type CreateCredentialInput = z.infer<typeof createCredentialSchema>;
export type UpdateCredentialInput = z.infer<typeof updateCredentialSchema>;