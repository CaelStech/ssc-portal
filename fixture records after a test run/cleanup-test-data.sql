-- SSC Portal Test Data Cleanup
-- Run this in Supabase SQL Editor before live testing (Wed 30)
-- This removes development/test data so the site starts clean

-- Delete test announcements (keep only real published ones if any)
delete from public.announcements where title ILIKE '%test%' 
   or title ILIKE '%demo%' 
   or title ILIKE '%sample%'
   or content ILIKE '%test%'
   or content ILIKE '%demo%';

-- Delete test suggestions
delete from public.suggestions where name ILIKE '%test%' 
   or name ILIKE '%demo%' 
   or message ILIKE '%test%'
   or message ILIKE '%demo%';

-- Delete test projects
delete from public.projects where title ILIKE '%test%' 
   or title ILIKE '%demo%' 
   or description ILIKE '%test%'
   or description ILIKE '%demo%';

-- Optional: Delete all announcements/suggestions/projects for a completely clean slate
-- Uncomment the lines below if you want to wipe everything:

-- delete from public.announcements;
-- delete from public.suggestions;
-- delete from public.projects;

-- Verify remaining counts
select 'announcements' as table_name, count(*) as row_count from public.announcements
union all
select 'suggestions', count(*) from public.suggestions
union all
select 'projects', count(*) from public.projects;