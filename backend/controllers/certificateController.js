import { query } from '../config/database.js';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { generateCertificatePDF } from '../services/certificatePDFService.js';
import { createNotification } from './notificationController.js';
import { getIO } from '../services/socketService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Get all certificates for the current user (participants)
export const getMyCertificates = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await query(
      `SELECT 
        c.*,
        h.name as hackathon_name,
        h.start_date,
        h.end_date
       FROM certificates c
       JOIN hackathons h ON c.hackathon_id = h.id
       WHERE c.user_id = $1
       ORDER BY c.issued_at DESC`,
      [userId]
    );

    res.json({
      certificates: result.rows
    });

  } catch (error) {
    console.error('Get my certificates error:', error);
    res.status(500).json({
      message: 'Internal server error fetching certificates'
    });
  }
};

// Get a specific certificate by ID
export const getCertificateById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await query(
      `SELECT 
        c.*,
        h.name as hackathon_name,
        h.start_date,
        h.end_date,
        h.organizer_id,
        u.username as participant_username,
        u.email as participant_email
       FROM certificates c
       JOIN hackathons h ON c.hackathon_id = h.id
       JOIN users u ON c.user_id = u.id
       WHERE c.id = $1 AND (c.user_id = $2 OR h.organizer_id = $2 OR $3 = 'admin')`,
      [id, userId, req.user.role]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Certificate not found'
      });
    }

    res.json({
      certificate: result.rows[0]
    });

  } catch (error) {
    console.error('Get certificate by ID error:', error);
    res.status(500).json({
      message: 'Internal server error fetching certificate'
    });
  }
};

// Get all certificates for a specific hackathon (organizers)
export const getHackathonCertificates = async (req, res) => {
  try {
    const { hackathonId } = req.params;
    const userId = req.user.id;

    // Verify user is the organizer of this hackathon
    const hackathonCheck = await query(
      'SELECT organizer_id FROM hackathons WHERE id = $1',
      [hackathonId]
    );

    if (hackathonCheck.rows.length === 0) {
      return res.status(404).json({
        message: 'Hackathon not found'
      });
    }

    if (hackathonCheck.rows[0].organizer_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'You can only view certificates for your own hackathons'
      });
    }

    const result = await query(
      `SELECT 
        c.*,
        h.name as hackathon_name,
        u.username as participant_username,
        u.email as participant_email
       FROM certificates c
       JOIN hackathons h ON c.hackathon_id = h.id
       JOIN users u ON c.user_id = u.id
       WHERE c.hackathon_id = $1
       ORDER BY c.issued_at DESC`,
      [hackathonId]
    );

    res.json({
      certificates: result.rows,
      hackathon_id: parseInt(hackathonId)
    });

  } catch (error) {
    console.error('Get hackathon certificates error:', error);
    res.status(500).json({
      message: 'Internal server error fetching certificates'
    });
  }
};

// Generate/Issue a new certificate (organizers)
export const generateCertificate = async (req, res) => {
  try {
    const {
      user_id,
      hackathon_id,
      certificate_type,
      achievement_level
    } = req.body;

    const userId = req.user.id;

    // Validation
    if (!user_id || !hackathon_id || !certificate_type) {
      return res.status(400).json({
        message: 'user_id, hackathon_id, and certificate_type are required'
      });
    }

    // Verify user is the organizer of this hackathon
    const hackathonCheck = await query(
      'SELECT organizer_id FROM hackathons WHERE id = $1',
      [hackathon_id]
    );

    if (hackathonCheck.rows.length === 0) {
      return res.status(404).json({
        message: 'Hackathon not found'
      });
    }

    if (hackathonCheck.rows[0].organizer_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'You can only generate certificates for your own hackathons'
      });
    }

    // Check if certificate already exists for this user and hackathon
    const existingCheck = await query(
      `SELECT id FROM certificates 
       WHERE user_id = $1 AND hackathon_id = $2 AND certificate_type = $3`,
      [user_id, hackathon_id, certificate_type]
    );

    if (existingCheck.rows.length > 0) {
      return res.status(400).json({
        message: 'Certificate of this type already exists for this user and hackathon'
      });
    }

    // Generate unique certificate number
    const certificateNumber = `CERT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    // For now, certificate_url will be placeholder URL (can be generated later with PDF generation)
    // In production, you would generate a PDF here and store the URL
    const certificateUrl = 'https://placeholder.certificate.url'; // TODO: Generate PDF and store URL

    // Insert certificate
    const result = await query(
      `INSERT INTO certificates (
        user_id, hackathon_id, certificate_type, achievement_level,
        certificate_url, certificate_number, issued_by, issued_at, is_verified
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), true)
      RETURNING *`,
      [
        user_id,
        hackathon_id,
        certificate_type,
        achievement_level || null,
        certificateUrl,
        certificateNumber,
        userId
      ]
    );

    const certificate = result.rows[0];

    // Get hackathon name for notification
    const hackathonNameResult = await query(
      'SELECT name FROM hackathons WHERE id = $1',
      [hackathon_id]
    );
    const hackathonName = hackathonNameResult.rows[0]?.name || 'Hackathon';

    // Create notification for the participant
    try {
      const certificateTypeLabel = certificate_type === 'participation' ? 'Participation' :
                                    certificate_type === 'achievement' ? 'Achievement' :
                                    certificate_type === 'winner' ? 'Winner' :
                                    certificate_type;
      
      const notification = await createNotification(user_id, {
        title: 'Certificate Issued',
        message: `You have received a ${certificateTypeLabel} certificate for "${hackathonName}"`,
        type: 'certificate_issued',
        related_entity_type: 'certificate',
        related_entity_id: certificate.id,
        action_url: `/certificates/${certificate.id}`
      });

      // Emit real-time notification via Socket.io
      const io = getIO();
      if (io) {
        io.to(`user-${user_id}`).emit('new-notification', notification);
      }
    } catch (notificationError) {
      console.error('Error creating certificate notification:', notificationError);
      // Don't fail the certificate generation if notification fails
    }

    res.status(201).json({
      message: 'Certificate generated successfully',
      certificate: certificate
    });

  } catch (error) {
    console.error('Generate certificate error:', error);
    res.status(500).json({
      message: 'Internal server error generating certificate'
    });
  }
};

// Verify a certificate by certificate number (public endpoint)
export const verifyCertificate = async (req, res) => {
  try {
    const { certificateNumber } = req.params;

    if (!certificateNumber) {
      return res.status(400).json({
        message: 'Certificate number is required'
      });
    }

    const result = await query(
      `SELECT 
        c.*,
        h.name as hackathon_name,
        h.start_date,
        h.end_date,
        u.username as participant_username,
        u.email as participant_email
       FROM certificates c
       JOIN hackathons h ON c.hackathon_id = h.id
       JOIN users u ON c.user_id = u.id
       WHERE c.certificate_number = $1`,
      [certificateNumber]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        valid: false,
        message: 'Certificate not found'
      });
    }

    const certificate = result.rows[0];

    res.json({
      valid: certificate.is_verified === true,
      certificate: {
        id: certificate.id,
        certificate_number: certificate.certificate_number,
        certificate_type: certificate.certificate_type,
        achievement_level: certificate.achievement_level,
        issued_at: certificate.issued_at,
        hackathon_name: certificate.hackathon_name,
        participant_username: certificate.participant_username
      }
    });

  } catch (error) {
    console.error('Verify certificate error:', error);
    res.status(500).json({
      message: 'Internal server error verifying certificate'
    });
  }
};

// Bulk generate certificates for a hackathon (organizers)
export const bulkGenerateCertificates = async (req, res) => {
  try {
    const { hackathon_id, certificate_type, user_ids } = req.body;
    const userId = req.user.id;

    // Validation
    if (!hackathon_id || !certificate_type || !user_ids || !Array.isArray(user_ids)) {
      return res.status(400).json({
        message: 'hackathon_id, certificate_type, and user_ids array are required'
      });
    }

    // Verify user is the organizer
    const hackathonCheck = await query(
      'SELECT organizer_id FROM hackathons WHERE id = $1',
      [hackathon_id]
    );

    if (hackathonCheck.rows.length === 0) {
      return res.status(404).json({
        message: 'Hackathon not found'
      });
    }

    if (hackathonCheck.rows[0].organizer_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'You can only generate certificates for your own hackathons'
      });
    }

    const generated = [];
    const errors = [];

    // Get hackathon name once for all notifications
    const hackathonNameResult = await query(
      'SELECT name FROM hackathons WHERE id = $1',
      [hackathon_id]
    );
    const hackathonName = hackathonNameResult.rows[0]?.name || 'Hackathon';
    const io = getIO();

    for (const user_id of user_ids) {
      try {
        // Check if certificate already exists
        const existingCheck = await query(
          `SELECT id FROM certificates 
           WHERE user_id = $1 AND hackathon_id = $2 AND certificate_type = $3`,
          [user_id, hackathon_id, certificate_type]
        );

        if (existingCheck.rows.length > 0) {
          errors.push({
            user_id,
            message: 'Certificate already exists'
          });
          continue;
        }

        // Generate certificate number
        const certificateNumber = `CERT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

        // Insert certificate
        const result = await query(
          `INSERT INTO certificates (
            user_id, hackathon_id, certificate_type, achievement_level,
            certificate_url, certificate_number, issued_by, issued_at, is_verified
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), true)
          RETURNING *`,
          [
            user_id,
            hackathon_id,
            certificate_type,
            null, // achievement_level can be set per user if needed
            'https://placeholder.certificate.url', // certificate_url - placeholder until PDF generation is implemented
            certificateNumber,
            userId
          ]
        );

        const certificate = result.rows[0];
        generated.push(certificate);

        // Create notification for the participant
        try {
          const certificateTypeLabel = certificate_type === 'participation' ? 'Participation' :
                                      certificate_type === 'achievement' ? 'Achievement' :
                                      certificate_type === 'winner' ? 'Winner' :
                                      certificate_type;
          
          const notification = await createNotification(user_id, {
            title: 'Certificate Issued',
            message: `You have received a ${certificateTypeLabel} certificate for "${hackathonName}"`,
            type: 'certificate_issued',
            related_entity_type: 'certificate',
            related_entity_id: certificate.id,
            action_url: `/certificates/${certificate.id}`
          });

          // Emit real-time notification via Socket.io
          if (io) {
            io.to(`user-${user_id}`).emit('new-notification', notification);
          }
        } catch (notificationError) {
          console.error(`Error creating certificate notification for user ${user_id}:`, notificationError);
          // Continue with other certificates even if notification fails
        }
      } catch (error) {
        errors.push({
          user_id,
          message: error.message
        });
      }
    }

    res.status(201).json({
      message: `Generated ${generated.length} certificates`,
      generated: generated.length,
      certificates: generated,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('Bulk generate certificates error:', error);
    res.status(500).json({
      message: 'Internal server error generating certificates'
    });
  }
};

// Auto-generate certificates for all participants with submitted projects
export const autoGenerateCertificates = async (req, res) => {
  try {
    const { hackathon_id, include_winners, include_achievements, achievement_threshold = 7.0, certificate_mode = 'participation' } = req.body;
    // certificate_mode: 'participation' (only participation), 'achievement' (only achievement), 'both' (both types)
    const userId = req.user.id;
    
    console.log('=== CERTIFICATE GENERATION START ===');
    console.log('Request body:', { hackathon_id, include_winners, include_achievements, achievement_threshold, certificate_mode });
    console.log('User ID:', userId);

    if (!hackathon_id) {
      return res.status(400).json({
        message: 'hackathon_id is required'
      });
    }

    // Verify user is the organizer
    const hackathonCheck = await query(
      'SELECT organizer_id FROM hackathons WHERE id = $1',
      [hackathon_id]
    );

    if (hackathonCheck.rows.length === 0) {
      return res.status(404).json({
        message: 'Hackathon not found'
      });
    }

    if (hackathonCheck.rows[0].organizer_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'You can only generate certificates for your own hackathons'
      });
    }

    // First, let's check what projects exist for this hackathon
    const projectsCheck = await query(
      `SELECT p.id, p.team_id, p.withdrawn, t.id as team_exists
       FROM projects p
       LEFT JOIN teams t ON p.team_id = t.id
       WHERE p.hackathon_id = $1`,
      [hackathon_id]
    );
    console.log(`Projects found for hackathon ${hackathon_id}:`, projectsCheck.rows.length);
    console.log('Projects details:', projectsCheck.rows);

    // Get all participants with submitted projects
    const participantsWithProjects = await query(
      `SELECT DISTINCT tm.user_id, u.username, u.email, u.role, p.id as project_id, t.id as team_id
       FROM projects p
       JOIN teams t ON p.team_id = t.id
       JOIN team_members tm ON t.id = tm.team_id
       JOIN users u ON tm.user_id = u.id
       WHERE p.hackathon_id = $1 
       AND p.withdrawn = false`,
      [hackathon_id]
    );

    console.log(`Participants with projects found: ${participantsWithProjects.rows.length}`);
    console.log('Participants details:', participantsWithProjects.rows.map(p => ({
      user_id: p.user_id,
      username: p.username,
      role: p.role,
      project_id: p.project_id
    })));

    // Filter to only participants (in case there are other roles)
    const participantRows = participantsWithProjects.rows.filter(p => p.role === 'participant');
    console.log(`Participants after filtering by role: ${participantRows.length}`);

    if (participantRows.length === 0) {
      // Provide more detailed error message
      if (projectsCheck.rows.length === 0) {
        return res.status(400).json({
          message: 'No projects found for this hackathon'
        });
      }
      if (participantsWithProjects.rows.length === 0) {
        return res.status(400).json({
          message: 'No team members found for projects in this hackathon. Projects may not be linked to teams properly.'
        });
      }
      return res.status(400).json({
        message: `Found ${participantsWithProjects.rows.length} team member(s) but none have role 'participant'. Found roles: ${[...new Set(participantsWithProjects.rows.map(p => p.role))].join(', ')}`
      });
    }

    const participationCertificates = [];
    const achievementCertificates = [];
    const errors = [];
    let skippedParticipation = 0;
    let skippedAchievement = 0;

    // Get hackathon name once for all notifications
    const hackathonNameResult = await query(
      'SELECT name FROM hackathons WHERE id = $1',
      [hackathon_id]
    );
    const hackathonName = hackathonNameResult.rows[0]?.name || 'Hackathon';
    const io = getIO();

    // Generate participation certificates for all participants (no evaluation needed)
    // Only if mode is 'participation' or 'both'
    console.log(`Certificate generation mode: ${certificate_mode}, Participants found: ${participantRows.length}`);
    if (certificate_mode === 'participation' || certificate_mode === 'both') {
      console.log(`Generating participation certificates for ${participantRows.length} participants`);
      for (const participant of participantRows) {
        console.log(`Processing participant: ${participant.username} (ID: ${participant.user_id})`);
        try {
          // Check if participation certificate already exists
          const existingCheck = await query(
            `SELECT id FROM certificates 
             WHERE user_id = $1 AND hackathon_id = $2 AND certificate_type = 'participation'`,
            [participant.user_id, hackathon_id]
          );

          console.log(`Certificate check for ${participant.username}: ${existingCheck.rows.length > 0 ? 'EXISTS' : 'NOT EXISTS'}`);

          if (existingCheck.rows.length > 0) {
            skippedParticipation++;
            console.log(`Skipping ${participant.username} - certificate already exists. Skipped count: ${skippedParticipation}`);
            continue; // Skip if already exists
          }

          // Generate certificate number
          const certificateNumber = `CERT-${hackathon_id}-${participant.user_id}-PART-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

          // Insert participation certificate
          // Note: certificate_url is set to placeholder URL until PDF generation is implemented
          // Using a full URL pattern to satisfy the CHECK constraint
          const certificateUrl = 'https://placeholder.certificate.url';
          
          const result = await query(
            `INSERT INTO certificates (
              user_id, hackathon_id, certificate_type, achievement_level,
              certificate_url, certificate_number, issued_by, issued_at, is_verified
            ) VALUES ($1, $2, 'participation', $3, $4, $5, $6, NOW(), true)
            RETURNING *`,
            [
              participant.user_id,
              hackathon_id,
              null, // achievement_level - participation certificates don't have achievement levels
              certificateUrl,
              certificateNumber,
              userId
            ]
          );

          const certificate = result.rows[0];
          participationCertificates.push({
            ...certificate,
            username: participant.username
          });
          console.log(`✅ Generated participation certificate for ${participant.username}. Total generated: ${participationCertificates.length}`);

          // Create notification for the participant
          try {
            const notification = await createNotification(participant.user_id, {
              title: 'Certificate Issued',
              message: `You have received a Participation certificate for "${hackathonName}"`,
              type: 'certificate_issued',
              related_entity_type: 'certificate',
              related_entity_id: certificate.id,
              action_url: `/certificates/${certificate.id}`
            });

            // Emit real-time notification via Socket.io
            if (io) {
              io.to(`user-${participant.user_id}`).emit('new-notification', notification);
            }
          } catch (notificationError) {
            console.error(`Error creating certificate notification for ${participant.username}:`, notificationError);
            // Continue with other certificates even if notification fails
          }
        } catch (error) {
          console.error(`❌ Error generating certificate for ${participant.username}:`, error.message);
          errors.push({
            user_id: participant.user_id,
            username: participant.username,
            message: error.message
          });
        }
      }
      console.log(`Participation certificates: Generated ${participationCertificates.length}, Skipped ${skippedParticipation}, Errors ${errors.length}`);
    } else {
      console.log(`Skipping participation certificates - mode is '${certificate_mode}'`);
    }

    // Generate achievement certificates for evaluated projects with good scores
    // Only if mode is 'achievement' or 'both' (or if include_achievements is explicitly true for backward compatibility)
    let participantsWithAchievements = [];
    if (certificate_mode === 'achievement' || certificate_mode === 'both' || include_achievements) {
      // Get participants with evaluated projects that meet the threshold
      const achievementQueryResult = await query(
        `SELECT DISTINCT 
          tm.user_id, 
          u.username, 
          u.email,
          p.id as project_id,
          p.team_id,
          AVG(pe.overall_score) as average_score
         FROM projects p
         JOIN teams t ON p.team_id = t.id
         JOIN team_members tm ON t.id = tm.team_id
         JOIN users u ON tm.user_id = u.id
         LEFT JOIN project_evaluations pe ON p.id = pe.project_id AND pe.status = 'completed'
         WHERE p.hackathon_id = $1 
         AND p.withdrawn = false
         AND u.role = 'participant'
         GROUP BY tm.user_id, u.username, u.email, p.id, p.team_id
         HAVING COUNT(pe.id) > 0 AND AVG(pe.overall_score) >= $2
         ORDER BY average_score DESC`,
        [hackathon_id, achievement_threshold]
      );

      participantsWithAchievements = achievementQueryResult.rows;
      console.log(`Found ${participantsWithAchievements.length} participants with evaluated projects scoring ≥ ${achievement_threshold}`);

      for (const participant of participantsWithAchievements) {
        try {
          // Check if achievement certificate already exists
          const existingCheck = await query(
            `SELECT id FROM certificates 
             WHERE user_id = $1 AND hackathon_id = $2 AND certificate_type = 'achievement'`,
            [participant.user_id, hackathon_id]
          );

          if (existingCheck.rows.length > 0) {
            skippedAchievement++;
            continue; // Skip if already exists
          }

          // Determine achievement level based on score
          const score = parseFloat(participant.average_score);
          let achievementLevel = 'Achievement';
          if (score >= 9.0) {
            achievementLevel = 'Excellence';
          } else if (score >= 8.0) {
            achievementLevel = 'Outstanding';
          } else if (score >= 7.0) {
            achievementLevel = 'Merit';
          }

          // Generate certificate number
          const certificateNumber = `CERT-${hackathon_id}-${participant.user_id}-ACH-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

          // Insert achievement certificate
          const result = await query(
            `INSERT INTO certificates (
              user_id, hackathon_id, certificate_type, achievement_level,
              certificate_url, certificate_number, issued_by, issued_at, is_verified
            ) VALUES ($1, $2, 'achievement', $3, $4, $5, $6, NOW(), true)
            RETURNING *`,
            [
              participant.user_id,
              hackathon_id,
              achievementLevel,
              'https://placeholder.certificate.url', // certificate_url - placeholder until PDF generation is implemented
              certificateNumber,
              userId
            ]
          );

          const certificate = result.rows[0];
          achievementCertificates.push({
            ...certificate,
            username: participant.username,
            average_score: score
          });

          // Create notification for the participant
          try {
            const notification = await createNotification(participant.user_id, {
              title: 'Certificate Issued',
              message: `You have received an Achievement certificate (${achievementLevel}) for "${hackathonName}"`,
              type: 'certificate_issued',
              related_entity_type: 'certificate',
              related_entity_id: certificate.id,
              action_url: `/certificates/${certificate.id}`
            });

            // Emit real-time notification via Socket.io
            if (io) {
              io.to(`user-${participant.user_id}`).emit('new-notification', notification);
            }
          } catch (notificationError) {
            console.error(`Error creating certificate notification for ${participant.username}:`, notificationError);
            // Continue with other certificates even if notification fails
          }
        } catch (error) {
          errors.push({
            user_id: participant.user_id,
            username: participant.username,
            message: error.message
          });
        }
      }
    }

    // Generate winner certificates if requested
    let winnerCertificates = [];
    if (include_winners) {
      // Get top 3 projects based on average score
      const topProjects = await query(
        `SELECT 
          p.id as project_id,
          p.team_id,
          AVG(pe.overall_score) as average_score,
          ROW_NUMBER() OVER (ORDER BY AVG(pe.overall_score) DESC) as rank
         FROM projects p
         LEFT JOIN project_evaluations pe ON p.id = pe.project_id AND pe.status = 'completed'
         WHERE p.hackathon_id = $1 AND p.withdrawn = false
         GROUP BY p.id, p.team_id
         HAVING COUNT(pe.id) > 0
         ORDER BY average_score DESC
         LIMIT 3`,
        [hackathon_id]
      );

      const achievementLevels = {
        1: '1st Place',
        2: '2nd Place',
        3: '3rd Place'
      };

      for (const topProject of topProjects.rows) {
        // Get all team members for this project
        const teamMembers = await query(
          `SELECT tm.user_id, u.username
           FROM team_members tm
           JOIN users u ON tm.user_id = u.id
           WHERE tm.team_id = $1`,
          [topProject.team_id]
        );

        for (const member of teamMembers.rows) {
          try {
            // Check if winner certificate already exists
            const existingCheck = await query(
              `SELECT id FROM certificates 
               WHERE user_id = $1 AND hackathon_id = $2 AND certificate_type = 'winner'`,
              [member.user_id, hackathon_id]
            );

            if (existingCheck.rows.length > 0) {
              continue; // Skip if already exists
            }

            // Generate certificate number
            const certificateNumber = `CERT-${hackathon_id}-${member.user_id}-WIN-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

            // Insert winner certificate
            const result = await query(
              `INSERT INTO certificates (
                user_id, hackathon_id, certificate_type, achievement_level,
                certificate_url, certificate_number, issued_by, issued_at, is_verified
              ) VALUES ($1, $2, 'winner', $3, $4, $5, $6, NOW(), true)
              RETURNING *`,
              [
                member.user_id,
                hackathon_id,
                achievementLevels[topProject.rank],
                'https://placeholder.certificate.url', // certificate_url - placeholder until PDF generation is implemented
                certificateNumber,
                userId
              ]
            );

            const certificate = result.rows[0];
            winnerCertificates.push({
              ...certificate,
              username: member.username
            });

            // Create notification for the participant
            try {
              const notification = await createNotification(member.user_id, {
                title: 'Certificate Issued',
                message: `Congratulations! You have received a Winner certificate (${achievementLevels[topProject.rank]}) for "${hackathonName}"`,
                type: 'certificate_issued',
                related_entity_type: 'certificate',
                related_entity_id: certificate.id,
                action_url: `/certificates/${certificate.id}`
              });

              // Emit real-time notification via Socket.io
              if (io) {
                io.to(`user-${member.user_id}`).emit('new-notification', notification);
              }
            } catch (notificationError) {
              console.error(`Error creating certificate notification for ${member.username}:`, notificationError);
              // Continue with other certificates even if notification fails
            }
          } catch (error) {
            errors.push({
              user_id: member.user_id,
              username: member.username,
              message: error.message
            });
          }
        }
      }
    }

    // Build response message
    const messageParts = [];
    if (participationCertificates.length > 0) {
      messageParts.push(`${participationCertificates.length} participation certificate${participationCertificates.length !== 1 ? 's' : ''}`);
    }
    if (achievementCertificates.length > 0) {
      messageParts.push(`${achievementCertificates.length} achievement certificate${achievementCertificates.length !== 1 ? 's' : ''}`);
    }
    if (winnerCertificates.length > 0) {
      messageParts.push(`${winnerCertificates.length} winner certificate${winnerCertificates.length !== 1 ? 's' : ''}`);
    }

    console.log('=== FINAL COUNTS ===');
    console.log('Participation certificates:', participationCertificates.length);
    console.log('Achievement certificates:', achievementCertificates.length);
    console.log('Winner certificates:', winnerCertificates.length);
    console.log('Skipped participation:', skippedParticipation);
    console.log('Skipped achievement:', skippedAchievement);
    console.log('Errors:', errors.length);

    let message = '';
    if (messageParts.length > 0) {
      message = `Generated ${messageParts.join(', ')}`;
      if (skippedParticipation > 0 || skippedAchievement > 0) {
        const skippedParts = [];
        if (skippedParticipation > 0) {
          skippedParts.push(`${skippedParticipation} participation certificate${skippedParticipation !== 1 ? 's' : ''} already exist`);
        }
        if (skippedAchievement > 0) {
          skippedParts.push(`${skippedAchievement} achievement certificate${skippedAchievement !== 1 ? 's' : ''} already exist`);
        }
        message += `. ${skippedParts.join(', ')}.`;
      }
    } else {
      // No certificates generated - provide helpful message
      console.log('No certificates generated. Building error message...');
      if (certificate_mode === 'participation' || certificate_mode === 'both') {
        if (skippedParticipation > 0) {
          message = `All ${skippedParticipation} participation certificate${skippedParticipation !== 1 ? 's' : ''} already exist for this hackathon.`;
        } else {
          message = `No participants with submitted projects found, or all certificates already exist. (Found ${participantRows.length} participants, generated ${participationCertificates.length}, skipped ${skippedParticipation})`;
        }
      } else if (certificate_mode === 'achievement') {
        if (participantsWithProjects.rows.length === 0) {
          message = 'No participants with submitted projects found.';
        } else if (skippedAchievement > 0) {
          message = `All achievement certificates already exist.`;
        } else {
          message = 'No participants found with evaluated projects scoring ≥ 7.0.';
        }
      } else {
        message = 'No certificates generated.';
      }
    }

    res.status(201).json({
      message,
      participation_certificates: participationCertificates.length,
      achievement_certificates: achievementCertificates.length,
      winner_certificates: winnerCertificates.length,
      certificates: [...participationCertificates, ...achievementCertificates, ...winnerCertificates],
      skipped_participation: skippedParticipation,
      skipped_achievement: skippedAchievement,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('Auto generate certificates error:', error);
    res.status(500).json({
      message: 'Internal server error generating certificates'
    });
  }
};

// Download certificate PDF
export const downloadCertificate = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Get certificate details
    const certificateResult = await query(
      `SELECT 
        c.*,
        h.organizer_id,
        h.name as hackathon_name,
        u.username as participant_username
       FROM certificates c
       JOIN hackathons h ON c.hackathon_id = h.id
       JOIN users u ON c.user_id = u.id
       WHERE c.id = $1`,
      [id]
    );

    if (certificateResult.rows.length === 0) {
      return res.status(404).json({
        message: 'Certificate not found'
      });
    }

    const certificate = certificateResult.rows[0];

    // Check if user has permission
    if (certificate.user_id !== userId && certificate.organizer_id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'You do not have permission to download this certificate'
      });
    }

    // Always regenerate PDF to ensure it uses the white template
    // Delete old PDF if it exists
    if (certificate.certificate_url && certificate.certificate_url.startsWith('/uploads/')) {
      const oldFilePath = path.join(__dirname, '..', certificate.certificate_url);
      if (fs.existsSync(oldFilePath)) {
        try {
          fs.unlinkSync(oldFilePath);
          console.log('Deleted old PDF file:', oldFilePath);
        } catch (err) {
          console.warn('Could not delete old PDF file:', err.message);
        }
      }
    }
    
    console.log('Generating new PDF with white template...');
    
    // Get organizer name
    const organizerResult = await query(
      `SELECT u.username as organizer_name
       FROM users u
       JOIN hackathons h ON u.id = h.organizer_id
       WHERE h.id = $1`,
      [certificate.hackathon_id]
    );
    
    const organizerName = organizerResult.rows[0]?.organizer_name || 'Hackathon Organizer';
    
    let pdfPath;
    try {
      // Generate PDF with white template
      pdfPath = await generateCertificatePDF({
        participantName: certificate.participant_username,
        hackathonName: certificate.hackathon_name || 'Hackathon',
        certificateType: certificate.certificate_type,
        achievementLevel: certificate.achievement_level,
        certificateNumber: certificate.certificate_number,
        issuedAt: certificate.issued_at,
        organizerName: organizerName
      });
      
      // Update certificate URL in database
      await query(
        'UPDATE certificates SET certificate_url = $1 WHERE id = $2',
        [pdfPath, id]
      );
      
      console.log('PDF generated successfully with white template:', pdfPath);
    } catch (pdfError) {
      console.error('Error generating PDF:', pdfError);
      return res.status(500).json({
        message: `Failed to generate PDF: ${pdfError.message}`
      });
    }

    // Construct full file path
    const filePath = path.join(__dirname, '..', pdfPath);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'PDF file not found on server'
      });
    }

    // Set headers for PDF download
    const filename = `certificate-${certificate.certificate_number}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition, Content-Type, Content-Length');
    
    // Send the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
    
    fileStream.on('error', (error) => {
      console.error('Error streaming PDF file:', error);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Error reading PDF file' });
      }
    });

  } catch (error) {
    console.error('Download certificate error:', error);
    res.status(500).json({
      message: 'Internal server error downloading certificate'
    });
  }
};

