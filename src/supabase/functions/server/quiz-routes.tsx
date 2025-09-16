import { Hono } from 'npm:hono';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const quizRoutes = new Hono();

// Initialize bucket on startup
const initializeBucket = async () => {
  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const bucketName = 'make-cada28c1-quiz-images';
    
    // Check if bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
    
    if (!bucketExists) {
      // Create private bucket for quiz images
      const { error } = await supabase.storage.createBucket(bucketName, {
        public: false,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        fileSizeLimit: 5242880 // 5MB limit
      });
      
      if (error) {
        console.error('Failed to create bucket:', error);
      } else {
        console.log('Quiz images bucket created successfully');
      }
    }
  } catch (error) {
    console.error('Bucket initialization error:', error);
  }
};

// Initialize bucket on startup
initializeBucket();

// Save quiz
quizRoutes.post('/save', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const quizData = await c.req.json();
    const quizId = `quiz:${user.id}:${Date.now()}`;

    // Save quiz to KV store
    await kv.set(quizId, {
      ...quizData,
      id: quizId,
      teacherId: user.id,
      createdAt: new Date().toISOString(),
      timesPlayed: 0
    });

    // Update teacher's quiz count
    const teacherData = await kv.get(`teacher:${user.id}`);
    if (teacherData) {
      await kv.set(`teacher:${user.id}`, {
        ...teacherData,
        totalQuizzes: (teacherData.totalQuizzes || 0) + 1
      });
    }

    return c.json({ success: true, quizId });

  } catch (error) {
    console.log('Save quiz error:', error);
    return c.json({ error: 'Failed to save quiz' }, 500);
  }
});

// Get teacher's quizzes
quizRoutes.get('/list', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    // Get all quizzes for this teacher
    const quizzes = await kv.getByPrefix(`quiz:${user.id}:`);

    return c.json({ 
      success: true, 
      data: {
        quizzes: quizzes.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      }
    });

  } catch (error) {
    console.log('List quizzes error:', error);
    return c.json({ error: 'Failed to fetch quizzes' }, 500);
  }
});

// Delete quiz
quizRoutes.delete('/delete/:quizId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const quizId = c.req.param('quizId');
    
    // Check if quiz exists and belongs to user
    const existingQuiz = await kv.get(quizId);
    if (!existingQuiz) {
      return c.json({ error: 'Quiz not found' }, 404);
    }
    
    if (existingQuiz.teacherId !== user.id) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Delete quiz from KV store
    await kv.del(quizId);

    // Update teacher's quiz count
    const teacherData = await kv.get(`teacher:${user.id}`);
    if (teacherData && teacherData.totalQuizzes > 0) {
      await kv.set(`teacher:${user.id}`, {
        ...teacherData,
        totalQuizzes: teacherData.totalQuizzes - 1
      });
    }

    return c.json({ success: true });

  } catch (error) {
    console.log('Delete quiz error:', error);
    return c.json({ error: 'Failed to delete quiz' }, 500);
  }
});

// Update quiz
quizRoutes.put('/update/:quizId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const quizId = c.req.param('quizId');
    const updatedQuizData = await c.req.json();
    
    // Check if quiz exists and belongs to user
    const existingQuiz = await kv.get(quizId);
    if (!existingQuiz) {
      return c.json({ error: 'Quiz not found' }, 404);
    }
    
    if (existingQuiz.teacherId !== user.id) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Update quiz in KV store
    const updatedQuiz = {
      ...existingQuiz,
      ...updatedQuizData,
      id: quizId, // Ensure ID remains the same
      teacherId: user.id, // Ensure teacherId remains the same
      updatedAt: new Date().toISOString()
    };
    
    await kv.set(quizId, updatedQuiz);

    return c.json({ success: true, quizId });

  } catch (error) {
    console.log('Update quiz error:', error);
    return c.json({ error: 'Failed to update quiz' }, 500);
  }
});

// Save game session
quizRoutes.post('/session/save', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const sessionData = await c.req.json();
    const sessionId = `session:${user.id}:${Date.now()}`;

    // Save session to KV store
    await kv.set(sessionId, {
      ...sessionData,
      id: sessionId,
      teacherId: user.id,
      playedAt: new Date().toISOString()
    });

    // Update teacher's session count
    const teacherData = await kv.get(`teacher:${user.id}`);
    if (teacherData) {
      await kv.set(`teacher:${user.id}`, {
        ...teacherData,
        totalSessions: (teacherData.totalSessions || 0) + 1
      });
    }

    return c.json({ success: true, sessionId });

  } catch (error) {
    console.log('Save session error:', error);
    return c.json({ error: 'Failed to save session' }, 500);
  }
});

// Get game history
quizRoutes.get('/sessions', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    // Get all sessions for this teacher
    const sessions = await kv.getByPrefix(`session:${user.id}:`);

    return c.json({ 
      success: true, 
      data: sessions.sort((a, b) => 
        new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime()
      )
    });

  } catch (error) {
    console.log('Get sessions error:', error);
    return c.json({ error: 'Failed to fetch sessions' }, 500);
  }
});

// Upload image for quiz question
quizRoutes.post('/upload-image', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    // Get the form data
    const formData = await c.req.formData();
    const file = formData.get('image') as File;
    
    if (!file) {
      return c.json({ error: 'No image file provided' }, 400);
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return c.json({ error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.' }, 400);
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      return c.json({ error: 'File too large. Maximum size is 5MB.' }, 400);
    }

    // Generate unique filename
    const fileExtension = file.name.split('.').pop();
    const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExtension}`;
    const bucketName = 'make-cada28c1-quiz-images';

    // Convert file to ArrayBuffer
    const fileBuffer = await file.arrayBuffer();

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, fileBuffer, {
        contentType: file.type,
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return c.json({ error: 'Failed to upload image' }, 500);
    }

    // Generate signed URL for the uploaded image (valid for 1 year)
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(fileName, 31536000); // 1 year in seconds

    if (signedUrlError) {
      console.error('Signed URL error:', signedUrlError);
      return c.json({ error: 'Failed to generate image URL' }, 500);
    }

    return c.json({ 
      success: true, 
      data: {
        imageUrl: signedUrlData.signedUrl,
        fileName: fileName,
        originalName: file.name,
        size: file.size,
        contentType: file.type
      }
    });

  } catch (error) {
    console.error('Upload image error:', error);
    return c.json({ error: 'Failed to upload image' }, 500);
  }
});

export default quizRoutes;