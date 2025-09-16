import { Hono } from 'npm:hono';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const authRoutes = new Hono();

// Sign up new teacher
authRoutes.post('/signup', async (c) => {
  try {
    const { email, password, name, school } = await c.req.json();

    if (!email || !password || !name) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // First check if user already exists by listing users and checking email
    try {
      const { data: usersList } = await supabase.auth.admin.listUsers();
      const existingUser = usersList?.users?.find(user => user.email === email);
      if (existingUser) {
        return c.json({ error: 'User with this email already exists' }, 400);
      }
    } catch (listError) {
      console.log('Could not check existing users:', listError);
      // Continue with registration attempt
    }

    // Create user account with auto-confirmed email
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, school },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.log('Signup error:', error.message);
      // Handle specific error cases
      if (error.message.includes('already registered') || error.message.includes('already exists')) {
        return c.json({ error: 'User with this email already exists' }, 400);
      }
      return c.json({ error: error.message }, 400);
    }

    // Ensure user was created and email is confirmed
    if (!data.user) {
      return c.json({ error: 'Failed to create user account' }, 500);
    }

    // Store additional user data in KV store
    await kv.set(`teacher:${data.user.id}`, {
      id: data.user.id,
      email,
      name,
      school,
      createdAt: new Date().toISOString(),
      totalQuizzes: 0,
      totalSessions: 0
    });

    return c.json({ 
      success: true, 
      user: {
        id: data.user.id,
        email,
        name,
        school
      }
    });
    
  } catch (error) {
    console.log('Signup server error:', error);
    return c.json({ error: 'Internal server error during signup' }, 500);
  }
});

// Get teacher profile
authRoutes.get('/profile', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'No authorization token provided' }, 401);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (!user || error) {
      return c.json({ error: 'Invalid or expired token' }, 401);
    }

    // Get additional data from KV store
    const teacherData = await kv.get(`teacher:${user.id}`);

    return c.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: teacherData?.name || user.user_metadata?.name || 'Teacher',
        school: teacherData?.school || user.user_metadata?.school,
        totalQuizzes: teacherData?.totalQuizzes || 0,
        totalSessions: teacherData?.totalSessions || 0
      }
    });

  } catch (error) {
    console.log('Profile fetch error:', error);
    return c.json({ error: 'Internal server error while fetching profile' }, 500);
  }
});

// Reconfirm email for existing users
authRoutes.post('/reconfirm-email', async (c) => {
  try {
    const { email } = await c.req.json();

    if (!email) {
      return c.json({ error: 'Email is required' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Find user by email and confirm their email
    const { data: usersList } = await supabase.auth.admin.listUsers();
    const user = usersList?.users?.find(u => u.email === email);

    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }

    // Update user to confirm email
    const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
      email_confirm: true
    });

    if (error) {
      console.log('Email confirmation error:', error.message);
      return c.json({ error: 'Failed to confirm email' }, 500);
    }

    console.log(`Email confirmed for user: ${email}`);
    return c.json({ 
      success: true, 
      message: 'Email confirmed successfully'
    });
    
  } catch (error) {
    console.log('Reconfirm email server error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

// Admin utility to fix all unconfirmed emails (for development)
authRoutes.post('/admin/fix-unconfirmed-emails', async (c) => {
  try {
    // This endpoint requires authentication
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Authentication required' }, 401);
    }
    
    // Verify token first
    const supabaseAuth = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
    
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(accessToken);
    
    if (!user || authError) {
      return c.json({ error: 'Invalid or expired token' }, 401);
    }
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // List all users
    const { data: usersList } = await supabase.auth.admin.listUsers();
    
    if (!usersList?.users) {
      return c.json({ error: 'No users found' }, 404);
    }

    const unconfirmedUsers = usersList.users.filter(user => !user.email_confirmed_at);
    console.log(`Found ${unconfirmedUsers.length} unconfirmed users`);

    const results = [];
    for (const user of unconfirmedUsers) {
      try {
        const { error } = await supabase.auth.admin.updateUserById(user.id, {
          email_confirm: true
        });

        if (error) {
          console.error(`Failed to confirm email for ${user.email}:`, error);
          results.push({ email: user.email, success: false, error: error.message });
        } else {
          console.log(`Email confirmed for user: ${user.email}`);
          results.push({ email: user.email, success: true });
        }
      } catch (updateError) {
        console.error(`Error updating user ${user.email}:`, updateError);
        results.push({ email: user.email, success: false, error: updateError.message });
      }
    }

    return c.json({ 
      success: true, 
      message: `Processed ${unconfirmedUsers.length} users`,
      results
    });
    
  } catch (error) {
    console.log('Admin fix emails server error:', error);
    return c.json({ error: 'Internal server error' }, 500);
  }
});

export default authRoutes;