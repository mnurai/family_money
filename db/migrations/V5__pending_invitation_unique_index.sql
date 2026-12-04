-- Enforce BR-19 in PostgreSQL, including concurrent requests from separate API workers.
-- Keep the newest pending invitation if older data already contains duplicates.
WITH ranked_pending AS (
    SELECT invitation_id,
           ROW_NUMBER() OVER (
               PARTITION BY family_id, lower(email)
               ORDER BY created_at DESC, invitation_id DESC
           ) AS row_number
    FROM invitations
    WHERE status = 'PENDING'
)
UPDATE invitations
SET status = 'EXPIRED'
WHERE invitation_id IN (
    SELECT invitation_id
    FROM ranked_pending
    WHERE row_number > 1
);

CREATE UNIQUE INDEX uq_invitations_pending_family_email
    ON invitations (family_id, lower(email))
    WHERE status = 'PENDING';

CREATE INDEX idx_invitations_family_status_expiry
    ON invitations (family_id, status, expires_at);
