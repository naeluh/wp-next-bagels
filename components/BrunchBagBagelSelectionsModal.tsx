'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import updateAction from '../lib/updateAction';
import { useStateMachine } from 'little-state-machine';
import AlertModal from './AlertModal';
import BagelNumberField from './BagelNumberField';
import Modal from './Modal';
import { BRUNCH_BAGELS } from '../lib/constants';
import type { BagelSet } from '../lib/store';
import type { Bagel } from '../lib/types';

type Props = {
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  bagelData: Bagel[];
  brunchBagType: string;
  brunchBagID: number;
};

// Form fields are b0, b1, ... in the order of the bagels shown.
type FormValues = Record<string, number>;

const BrunchBagBagelSelectionsModal = ({
  showModal,
  setShowModal,
  bagelData,
  brunchBagType,
  brunchBagID,
}: Props) => {
  const { actions, state } = useStateMachine({ actions: { updateAction } });
  const [data] = useState(null);
  const [type, setType] = useState('');
  const [id, setId] = useState<string | number>('');
  const [showAlertModal, setAlertShowModal] = useState(false);
  const limitedBagels = bagelData
    ? bagelData.filter(bagel =>
        BRUNCH_BAGELS.includes(bagel.name)
      )
    : [];

  const defaultValues = {
    large: 6,
    small: 3,
    totalbagels: 0,
  };

  const { handleSubmit, register, setValue, reset, getValues } =
    useForm<FormValues>();

  const [totalBagels, setTotalBagels] = useState(defaultValues.totalbagels);

  const amount = type === 'large' ? defaultValues.large : defaultValues.small;

  const bagelSet =
    state.data.brunchBag.bags &&
    state.data.brunchBag.bags.filter(bag => {
      return bag.id === brunchBagID;
    })[0];

  const onSubmit = (data: FormValues) => {
    const vals = getValues();
    const output = limitedBagels.map((bagel, index) => ({
      key: bagel.name,
      value: Number(vals[`b${index}`]) || 0,
    }));
    state.data.brunchBag.bags[brunchBagID] = {
      id: brunchBagID,
      type: brunchBagType,
      bagels: output,
    };
    actions.updateAction({
      brunchBag: {
        ...state.data.brunchBag,
        bags: state.data.brunchBag.bags,
      },
    });
    setShowModal(!showModal);
  };

  useEffect(() => {
    if (bagelSet) {
      setType(bagelSet.type);
      setId(bagelSet.id);
    } else {
      setType(brunchBagType);
      setId(brunchBagID);
    }
  }, [type, brunchBagType, brunchBagID]);

  useEffect(() => {
    setAlertShowModal(totalBagels === amount);
    if (totalBagels === amount) {
      window.scroll({
        top: 0,
        left: 0,
        behavior: 'smooth',
      });
    }
  }, [totalBagels]);

  return (
    <Modal
      button={`bagels`}
      title={`bagels`}
      setShowModal={setShowModal}
      showModal={showModal}
      hideButton={true}
    >
      <form onSubmit={handleSubmit(onSubmit)} className='form '>
        <section className='flex-col md:flex-column flex md:justify-between md:mb-4'>
          <h5 className='text-2xl font-bold tracking-tighter leading-tight md:pr-8 font-serif mb-4 text-black'>
            Let's add {`${type === `small` ? 3 : 6}`} bagels ...
          </h5>
          <h6
            className={` text-2xl font-bold tracking-tighter leading-tight font-serif  text-black mb-4 py-4`}
          >
            Total Bagels: {totalBagels}
          </h6>
          <div>
            <AlertModal
              showModal={showAlertModal}
              setShowModal={setAlertShowModal}
              alertText={`You have reached the limit of ${amount} 🥯 for this 🥯 selection, reduce the amount of one of your 🥯 or submit your 🥯 !`}
              setTotalBagels={setTotalBagels}
              buttonProps={{ data, reset, defaultValues, totalBagels, amount }}
            />
          </div>
        </section>
        <section className='flex-col md:flex-column flex md:justify-between'>
          {limitedBagels &&
            limitedBagels.map(
              (bagel, index) =>
                bagel.name && (
                  <BagelNumberField
                    // BagelNumberField only reads .bagels, which BrunchBag shares with BagelSet
                    bagelSet={bagelSet as unknown as BagelSet | undefined}
                    amount={amount}
                    totalBagels={totalBagels}
                    setTotalBagels={setTotalBagels}
                    register={register}
                    setValue={setValue}
                    getValues={getValues}
                    bagel={bagel}
                    field={`b${index}`}
                    defaultValues={defaultValues}
                    key={bagel.name}
                  />
                )
            )}
        </section>
        <section style={{ height: '120px' }}></section>
      </form>
    </Modal>
  );
};

export default BrunchBagBagelSelectionsModal;
