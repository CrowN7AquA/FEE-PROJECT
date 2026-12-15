import React from 'react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import { PasswordChecklist, SignOutDialog, DeleteAccount } from '../src/AuthUI';
beforeEach(()=>{
    // jsdom does not implement native dialog's top-layer methods.
    if(!HTMLDialogElement.prototype.showModal)HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
    if(!HTMLDialogElement.prototype.close)HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
});
afterEach(cleanup);
describe('Authentication controls',()=>{
    it('updates the password checklist as requirements are met',()=>{
        const {rerender,container}=render(<PasswordChecklist password="abc"/>);
        expect(container.querySelectorAll('li.met').length).toBe(1);
        rerender(<PasswordChecklist password="Nowline@123"/>);
        expect(container.querySelectorAll('li.met').length).toBe(5);
    });
    it('requires explicit sign out confirmation and offers cancel',()=>{
        const cancel=vi.fn(),confirm=vi.fn();render(<SignOutDialog onCancel={cancel} onConfirm={confirm} busy={false}/>);
        expect(confirm).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'Cancel'}));expect(cancel).toHaveBeenCalledOnce();
        fireEvent.click(screen.getByRole('button',{name:'Sign Out'}));expect(confirm).toHaveBeenCalledOnce();
    });
    it('password account deletion requires both password and exact DELETE',()=>{
        render(<DeleteAccount user={{provider:'password'}} onDeleted={()=>{}}/>);
        fireEvent.click(screen.getByRole('button',{name:'Delete Account'}));
        const dialog=screen.getByRole('dialog'),button=dialog.querySelector('button.btn');expect(button.disabled).toBe(true);
        fireEvent.change(screen.getByLabelText('Current password'),{target:{value:'oldpassword'}});
        fireEvent.change(screen.getByLabelText('Type DELETE to confirm'),{target:{value:'delete'}});expect(button.disabled).toBe(true);
        fireEvent.change(screen.getByLabelText('Type DELETE to confirm'),{target:{value:'DELETE'}});expect(button.disabled).toBe(false);
    });
    it('social account deletion requires provider confirmation instead of a local password',()=>{
        render(<DeleteAccount user={{provider:'google'}} onDeleted={()=>{}}/>);
        fireEvent.click(screen.getByRole('button',{name:'Delete Account'}));expect(screen.queryByLabelText('Current password')).toBeNull();
        expect(screen.getByRole('button',{name:'Confirm with Google'}).disabled).toBe(true);
    });
});
