import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate, Outlet, Navigate } from 'react-router-dom';
import { useApp } from './hooks';
export const categories = [['latest', 'Latest'], ['world', 'World'], ['conflict', 'Conflict'], ['disaster', 'Disasters'], ['climate', 'Climate'], ['science', 'Science'], ['economy', 'Economy'], ['india','India'], ['sports','Sports'], ['health','Health'], ['technology','Technology']];
export const money = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(n) / 100);
export const date = s => { if(!s)return 'Date unavailable'; const d = new Date(s); return Number.isNaN(d.getTime()) ? 'Date unavailable' : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }); };
