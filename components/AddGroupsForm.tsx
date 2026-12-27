'use client';

import React, { useState } from 'react';
import styles from './addGroupsForm.module.css';
import updateAction from '../lib/updateAction';
import { useStateMachine } from 'little-state-machine';
import { useRouter } from 'next/navigation';
import AddDateLocation from './AddDateLocation';
import TotalCost from './TotalCost';
import Button from './Button';
import BagelSelectionsModal from './BagelSelectionsModal';
import ProductList from './ProductList';
import BagelSetAddRemove from './BagelSetAddRemove';
import { DOZEN_NAME } from '../lib/constants';
import { formatAmountForDisplay } from '../utils/stripe-helpers';
import type { Bagel, Location, Product, Settings } from '../lib/types';

export type OrderProps = {
  bagels: Bagel[];
  products: Product[];
  locations: Location[];
  settings: Settings;
};

const AddGroupsForm = ({
  bagels,
  products,
  locations,
  settings,
}: OrderProps) => {
  const router = useRouter();
  const { state, actions } = useStateMachine({ actions: { updateAction } });
  const [bagelID, setBagelID] = useState(state.data.bagelSelections.length);
  const dozenName = settings.dozenName || DOZEN_NAME;

  const [bagelSetId, setBagelSetId] = useState(
    state.data.bagelSelections.length
  );
  const [bagelSetType, setBagelSetType] = useState('');
  const [open, setOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const addGroup = (type: string) => {
    actions.updateAction({ dozenName });
    setBagelID(bagelID + 1);
    setBagelSetType(type);
    setBagelSetId(state.data.bagelSelections.length);
    setOpen(!open);
    setShowModal(!showModal);
  };

  const editGroup = (type: string, id: number) => {
    setBagelSetType(type);
    setBagelSetId(id);
    setOpen(!open);
    setShowModal(!showModal);
  };

  const locationOptions = locations.map(({ name, address, dates }) => ({
    label: `${name}, ${address}`,
    value: name,
    dates,
  }));

  return (
    <>
      <section className='my-8 border-b-8 border-m-yellow pb-8'>
        <AddDateLocation locations={locationOptions} />
        <p className='text-lg my-4'>
          <span className='text-xl font-serif font-black'>Pickup Location</span>
          : {state.data.formattedLocation ? state.data.formattedLocation : ''}
        </p>
        <p className='text-lg'>
          <span className='text-xl font-serif font-black'>Pickup Date</span>:{' '}
          {state.data.formattedDate ? state.data.formattedDate : ''}
        </p>
      </section>

      <section className='pb-4 my-8 border-b-8 border-m-yellow'>
        <p className='text-xl'>
          <span className='text-xl font-serif font-black'>Bagels</span>:
        </p>
        <Button
          type={'button'}
          style={{ transition: 'all .15s ease' }}
          text={`Add ${dozenName} - ${formatAmountForDisplay(settings.dozenPrice, 'usd')}`}
          disabled={false}
          onClick={e => addGroup('dozen')}
          fullWidth={false}
        />
        <Button
          type={'button'}
          style={{ transition: 'all .15s ease' }}
          text={`Add 1/2 Dozen - ${formatAmountForDisplay(settings.halfDozenPrice, 'usd')}`}
          disabled={false}
          onClick={e => addGroup('halfDozen')}
          fullWidth={false}
        />
        {state.data.bagelSelections.length > 0 &&
          state.data.bagelSelections.map(bagelSelection => (
            <BagelSetAddRemove
              show
              bagelSelection={bagelSelection}
              editGroup={editGroup}
              key={bagelSelection.id}
            />
          ))}
      </section>
      <BagelSelectionsModal
        show={open}
        setShowModal={setShowModal}
        showModal={showModal}
        bagelData={bagels}
        bagelSetType={bagelSetType}
        bagelSelectionsID={bagelSetId}
      />
      <ProductList products={products} />
      <section className='my-8'>
        <TotalCost settings={settings} products={products} />
      </section>
      <section className={`${styles.grid} mb-12`}>
        <Button
          type={'button'}
          style={{ transition: 'all .15s ease' }}
          text={'Checkout'}
          disabled={state.data.totalCost > 0 ? false : true}
          onClick={() => state.data.totalCost > 0 && router.push('/checkout')}
          fullWidth
        />
      </section>
    </>
  );
};

export default AddGroupsForm;
