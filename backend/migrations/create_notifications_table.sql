-- Persistent in-app notifications (the اعلان‌ها page / bell badge).
-- Matches the pre-existing production table exactly, so fresh installs get
-- the same schema. Idempotent: safe to run multiple times.

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL DEFAULT 'other',   -- assignment | comment | deadline | mention | other
  message TEXT NOT NULL,                        -- English text
  message_fa TEXT,                              -- Farsi text (shown when UI language is fa)
  link VARCHAR(512),                            -- app path to navigate to (e.g. /sections/<id>/tasks)
  entity_type VARCHAR(30),                      -- task | project | section | chat_message ...
  entity_id UUID,
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);
