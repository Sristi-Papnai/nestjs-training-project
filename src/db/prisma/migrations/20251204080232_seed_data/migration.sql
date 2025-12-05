-- Seeds will go here
INSERT INTO "plans" (
    id,
    code,
    name,
    api_limit,
    event_limit,
    webhook_limit,
    max_users,
    overage_per_1000_minor,
    soft_limit_ratio,
    created_at
) VALUES
(
    gen_random_uuid(),
    'STARTUP',
    'Startup Plan',
    10000,
    50000,
    10000,
    5,
    50,
    0.800,
    NOW()
),
(
    gen_random_uuid(),
    'GROWTH',
    'Growth Plan',
    50000,
    200000,
    50000,
    20,
    40,
    0.800,
    NOW()
);
