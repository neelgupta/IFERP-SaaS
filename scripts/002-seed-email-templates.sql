-- Seed default email templates
INSERT INTO "EmailTemplate" (id, name, subject, body, variables, "isActive", "createdAt", "updatedAt")
VALUES 
  (gen_random_uuid(), 'submission_confirmation', 'Submission Received: {{paperTitle}}', '<p>Dear {{authorName}},</p><p>Thank you for submitting your paper to <strong>{{conferenceName}}</strong>.</p><p><strong>Paper Title:</strong> {{paperTitle}}</p><p><strong>Submission ID:</strong> {{submissionId}}</p><p>Your submission is now under review.</p>', ARRAY['authorName', 'paperTitle', 'conferenceName', 'submissionId', 'submissionDate', 'dashboardUrl'], true, NOW(), NOW()),
  
  (gen_random_uuid(), 'acceptance_letter', 'Congratulations! Your Paper Has Been Accepted', '<p>Dear {{authorName}},</p><p>We are pleased to inform you that your paper <strong>{{paperTitle}}</strong> has been accepted for presentation at <strong>{{conferenceName}}</strong>.</p><p>Please submit your camera-ready paper by {{cameraReadyDeadline}} and complete registration by {{registrationDeadline}}.</p>', ARRAY['authorName', 'paperTitle', 'conferenceName', 'submissionId', 'cameraReadyDeadline', 'registrationDeadline', 'dashboardUrl'], true, NOW(), NOW()),
  
  (gen_random_uuid(), 'rejection_letter', 'Decision on Your Submission: {{paperTitle}}', '<p>Dear {{authorName}},</p><p>Thank you for submitting to <strong>{{conferenceName}}</strong>. After careful review, we regret to inform you that your paper could not be accepted.</p><p>Reviewer feedback is available in your dashboard.</p>', ARRAY['authorName', 'paperTitle', 'conferenceName', 'dashboardUrl'], true, NOW(), NOW()),
  
  (gen_random_uuid(), 'review_assignment', 'New Review Assignment: {{paperTitle}}', '<p>Dear {{reviewerName}},</p><p>You have been assigned a new paper to review for <strong>{{conferenceName}}</strong>.</p><p><strong>Paper:</strong> {{paperTitle}}</p><p><strong>Deadline:</strong> {{deadline}}</p>', ARRAY['reviewerName', 'paperTitle', 'conferenceName', 'deadline', 'reviewUrl'], true, NOW(), NOW()),
  
  (gen_random_uuid(), 'payment_confirmation', 'Payment Confirmation - Order #{{orderId}}', '<p>Dear {{userName}},</p><p>Your payment has been successfully processed.</p><p><strong>Order ID:</strong> {{orderId}}</p><p><strong>Amount:</strong> {{currency}} {{amount}}</p><p><strong>Transaction ID:</strong> {{transactionId}}</p>', ARRAY['userName', 'orderId', 'currency', 'amount', 'transactionId', 'paymentDate', 'itemsList', 'dashboardUrl'], true, NOW(), NOW())

ON CONFLICT (name) DO NOTHING;
