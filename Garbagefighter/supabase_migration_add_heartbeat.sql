-- Migration complète pour le système de matchmaking avec heartbeat
-- Exécutez ce SQL dans votre dashboard Supabase (SQL Editor)

-- Créer la table rooms si elle n'existe pas
CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player1_id UUID NOT NULL,
  player1_username TEXT,
  player2_id UUID,
  player2_username TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'playing', 'finished')),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ajouter les colonnes de username si elles n'existent pas déjà (pour tables existantes)
DO $$ 
BEGIN
  -- Ajouter player1_username
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'rooms' 
    AND column_name = 'player1_username'
  ) THEN
    ALTER TABLE public.rooms ADD COLUMN player1_username TEXT;
  END IF;
  
  -- Ajouter player2_username
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'rooms' 
    AND column_name = 'player2_username'
  ) THEN
    ALTER TABLE public.rooms ADD COLUMN player2_username TEXT;
  END IF;

  -- Ajouter last_heartbeat
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'rooms' 
    AND column_name = 'last_heartbeat'
  ) THEN
    ALTER TABLE public.rooms ADD COLUMN last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL;
  END IF;
END $$;

-- Mettre à jour les rooms existantes avec un heartbeat initial
UPDATE public.rooms 
SET last_heartbeat = COALESCE(last_heartbeat, created_at, NOW())
WHERE last_heartbeat IS NULL;

-- Créer des index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_rooms_last_heartbeat ON public.rooms(last_heartbeat);
CREATE INDEX IF NOT EXISTS idx_rooms_created_at ON public.rooms(created_at);
CREATE INDEX IF NOT EXISTS idx_rooms_player2_id ON public.rooms(player2_id) WHERE player2_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_rooms_status ON public.rooms(status);

-- Activer Row Level Security (RLS)
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

-- Politique pour permettre à tout le monde de lire les rooms
DROP POLICY IF EXISTS "Enable read access for all users" ON public.rooms;
CREATE POLICY "Enable read access for all users" 
ON public.rooms FOR SELECT 
USING (true);

-- Politique pour permettre à tout le monde de créer des rooms
DROP POLICY IF EXISTS "Enable insert for all users" ON public.rooms;
CREATE POLICY "Enable insert for all users" 
ON public.rooms FOR INSERT 
WITH CHECK (true);

-- Politique pour permettre la mise à jour des rooms (pour rejoindre et heartbeat)
DROP POLICY IF EXISTS "Enable update for all users" ON public.rooms;
CREATE POLICY "Enable update for all users" 
ON public.rooms FOR UPDATE 
USING (true);

-- Politique pour permettre la suppression (pour cleanup)
DROP POLICY IF EXISTS "Enable delete for all users" ON public.rooms;
CREATE POLICY "Enable delete for all users" 
ON public.rooms FOR DELETE 
USING (true);

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour updated_at automatiquement
DROP TRIGGER IF EXISTS update_rooms_updated_at ON public.rooms;
CREATE TRIGGER update_rooms_updated_at
BEFORE UPDATE ON public.rooms
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Fonction pour nettoyer automatiquement les rooms obsolètes
CREATE OR REPLACE FUNCTION public.cleanup_stale_rooms()
RETURNS TABLE(deleted_count INTEGER) AS $$
DECLARE
  count_deleted INTEGER := 0;
  temp_count INTEGER;
BEGIN
  -- Supprimer les rooms sans player2 après 5 minutes
  DELETE FROM public.rooms 
  WHERE player2_id IS NULL 
  AND created_at < NOW() - INTERVAL '5 minutes';
  
  GET DIAGNOSTICS temp_count = ROW_COUNT;
  count_deleted := count_deleted + temp_count;
  
  -- Supprimer les rooms avec un heartbeat inactif depuis 1 minute
  DELETE FROM public.rooms 
  WHERE last_heartbeat < NOW() - INTERVAL '1 minute';
  
  GET DIAGNOSTICS temp_count = ROW_COUNT;
  count_deleted := count_deleted + temp_count;
  
  RETURN QUERY SELECT count_deleted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder les permissions nécessaires
GRANT ALL ON public.rooms TO authenticated;
GRANT ALL ON public.rooms TO anon;
GRANT EXECUTE ON FUNCTION public.cleanup_stale_rooms() TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_stale_rooms() TO anon;

-- Afficher un message de succès
DO $$ 
BEGIN 
  RAISE NOTICE 'Migration terminée avec succès ! La table rooms est prête.';
END $$;
