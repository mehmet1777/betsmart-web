#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
matches tablosundaki kolonları kontrol et
"""

from supabase_sync import get_supabase_client

client = get_supabase_client()

# Bir maç çek ve kolonları gör
matches_result = client.table('matches')\
    .select('*')\
    .limit(1)\
    .execute()

if matches_result.data:
    match = matches_result.data[0]
    print("📋 matches tablosundaki kolonlar:\n")
    
    for key, value in match.items():
        print(f"   {key}: {value}")
else:
    print("❌ Veri bulunamadı")
