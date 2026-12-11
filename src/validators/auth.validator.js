const { z } = require('zod');

const loginSchema = z.object({
    email: z.string().email().max(180),
    password: z.string().min(1).max(128)
});

module.exports = {
    loginSchema
};