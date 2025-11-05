import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://qegycezazzfavpgnlqks.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlZ3ljZXphenpmYXZwZ25scWtzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgyNTEyNTQsImV4cCI6MjA3MzgyNzI1NH0.12axK9AKsNnvZcyWbA9EVWgySL3jWBX89w2dhbL_TQk';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);