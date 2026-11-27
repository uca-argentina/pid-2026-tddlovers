CREATE TABLE IF NOT EXISTS teacher_discounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    discount_percentage INTEGER NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT teacher_discounts_percetage_valid CHECK (discount_percentage BETWEEN 1 AND 99)
);
